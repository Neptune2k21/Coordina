using Coordina.Api.Core.Scanning;
using Coordina.Api.Modules.Docs.Application;

namespace Coordina.Api.Modules.Docs.Infrastructure;

/// <summary>Every minute, scans the files waiting for the antivirus and removes those no page shows.</summary>
internal sealed partial class DocFileUpkeepWorker(
  IServiceScopeFactory scopes,
  TimeProvider clock,
  ILogger<DocFileUpkeepWorker> logger) : BackgroundService
{
  private static readonly TimeSpan Period = TimeSpan.FromMinutes(1);

  protected override async Task ExecuteAsync(CancellationToken stoppingToken)
  {
    using var timer = new PeriodicTimer(Period, clock);

    do
    {
      await TryAsync(ScanAsync, stoppingToken);
      await TryAsync(SweepAsync, stoppingToken);
    }
    while (await timer.WaitForNextTickAsync(stoppingToken));
  }

  private async Task ScanAsync(CancellationToken stoppingToken)
  {
    foreach (var key in await InScopeAsync<DocFileScans, IReadOnlyList<string>>(scans => scans.ListAsync(stoppingToken)))
    {
      var isAnswering = true;
      await TryAsync(
        async token => isAnswering = await InScopeAsync<DocFileScans, FileScanVerdict>(
          scans => scans.ScanAsync(key, token)) != FileScanVerdict.Unavailable,
        stoppingToken);

      if (!isAnswering)
      {
        return;
      }
    }
  }

  private async Task SweepAsync(CancellationToken stoppingToken)
  {
    foreach (var file in await InScopeAsync<DocFileSweeper, IReadOnlyList<UnusedDocFile>>(sweeper => sweeper.ListAsync(stoppingToken)))
    {
      await TryAsync(
        token => InScopeAsync<DocFileSweeper, bool>(async sweeper =>
        {
          await sweeper.RemoveAsync(file, token);
          return true;
        }),
        stoppingToken);
    }
  }

  private async Task<TResult> InScopeAsync<TService, TResult>(Func<TService, Task<TResult>> action)
    where TService : notnull
  {
    await using var scope = scopes.CreateAsyncScope();
    return await action(scope.ServiceProvider.GetRequiredService<TService>());
  }

  // One file that fails must not keep the others, nor take the API down.
  private async Task TryAsync(Func<CancellationToken, Task> action, CancellationToken stoppingToken)
  {
    try
    {
      await action(stoppingToken);
    }
    catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
    {
      // The server is stopping.
    }
#pragma warning disable CA1031 // Whatever failed, the next minute tries again.
    catch (Exception exception)
#pragma warning restore CA1031
    {
      LogFailure(logger, exception);
    }
  }

  [LoggerMessage(LogLevel.Error, "Scanning or removing stored files failed; trying again in a minute.")]
  private static partial void LogFailure(ILogger logger, Exception exception);
}
