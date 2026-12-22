namespace Coordina.Api.Core.Background;

/// <summary>
/// Work a module repeats for as long as the API runs, first at startup. A
/// failure is logged and the next turn tries again: background work never takes
/// the API down.
/// </summary>
internal abstract partial class PeriodicWorker(
  TimeSpan period,
  IServiceScopeFactory scopes,
  TimeProvider clock,
  ILogger logger) : BackgroundService
{
  protected sealed override async Task ExecuteAsync(CancellationToken stoppingToken)
  {
    using var timer = new PeriodicTimer(period, clock);

    do
    {
      await TryAsync(RunAsync, stoppingToken);
    }
    while (await timer.WaitForNextTickAsync(stoppingToken));
  }

  protected abstract Task RunAsync(CancellationToken stoppingToken);

  /// <summary>Uses a service in a scope of its own, so a long turn never shares one database context.</summary>
  protected async Task<TResult> InScopeAsync<TService, TResult>(Func<TService, Task<TResult>> action)
    where TService : notnull
  {
    await using var scope = scopes.CreateAsyncScope();
    return await action(scope.ServiceProvider.GetRequiredService<TService>());
  }

  /// <summary>Runs one step of a turn on its own: if it fails, the steps after it still run.</summary>
  protected async Task TryAsync(Func<CancellationToken, Task> step, CancellationToken stoppingToken)
  {
    try
    {
      await step(stoppingToken);
    }
    catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
    {
      // The server is stopping.
    }
#pragma warning disable CA1031 // Whatever failed, the next turn tries again.
    catch (Exception exception)
#pragma warning restore CA1031
    {
      LogFailure(logger, GetType().Name, period, exception);
    }
  }

  [LoggerMessage(LogLevel.Error, "{Worker} failed; it tries again in {Period}.")]
  private static partial void LogFailure(ILogger logger, string worker, TimeSpan period, Exception exception);
}
