using Coordina.Api.Core.Background;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace Coordina.Api.Unit.Tests.Core;

public sealed class PeriodicWorkerTests
{
  private static readonly TimeSpan Patience = TimeSpan.FromSeconds(30);

  [Fact]
  public async Task AFailedTurn_DoesNotStopTheNextOnes()
  {
    await using var services = new ServiceCollection().BuildServiceProvider();
    var succeeded = Signal();
    var turns = 0;
    using var worker = new Worker(services, (_, _) =>
    {
      if (++turns < 3)
      {
        throw new InvalidOperationException("Down.");
      }

      succeeded.TrySetResult();
      return Task.CompletedTask;
    });

    await RunUntilAsync(worker, succeeded.Task);

    Assert.True(turns >= 3);
  }

  [Fact]
  public async Task AFailedStep_DoesNotStopTheStepsAfterIt()
  {
    await using var services = new ServiceCollection().BuildServiceProvider();
    var secondStep = Signal();
    using var worker = new Worker(services, async (self, token) =>
    {
      await self.StepAsync(_ => throw new InvalidOperationException("Down."), token);
      await self.StepAsync(
        _ =>
        {
          secondStep.TrySetResult();
          return Task.CompletedTask;
        },
        token);
    });

    await RunUntilAsync(worker, secondStep.Task);
  }

  [Fact]
  public async Task EachUse_GetsAServiceOfItsOwnAndReleasesIt()
  {
    await using var services = new ServiceCollection().AddScoped<Tracked>().BuildServiceProvider();
    using var worker = new Worker(services, (_, _) => Task.CompletedTask);

    var first = await worker.UseAsync();
    var second = await worker.UseAsync();

    Assert.NotSame(first, second);
    Assert.True(first.IsDisposed);
  }

  private static TaskCompletionSource Signal() => new(TaskCreationOptions.RunContinuationsAsynchronously);

  private static async Task RunUntilAsync(Worker worker, Task done)
  {
    await worker.StartAsync(CancellationToken.None);
    await done.WaitAsync(Patience);
    await worker.StopAsync(CancellationToken.None);
  }

  private sealed class Worker(IServiceProvider services, Func<Worker, CancellationToken, Task> turn)
    : PeriodicWorker(
      TimeSpan.FromMilliseconds(5),
      services.GetRequiredService<IServiceScopeFactory>(),
      TimeProvider.System,
      NullLogger.Instance)
  {
    public Task StepAsync(Func<CancellationToken, Task> step, CancellationToken token) => TryAsync(step, token);

    public Task<Tracked> UseAsync() => InScopeAsync<Tracked, Tracked>(Task.FromResult);

    protected override Task RunAsync(CancellationToken stoppingToken) => turn(this, stoppingToken);
  }

  private sealed class Tracked : IDisposable
  {
    public bool IsDisposed { get; private set; }

    public void Dispose() => IsDisposed = true;
  }
}
