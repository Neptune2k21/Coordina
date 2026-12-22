using Coordina.Api.Core.Background;
using Coordina.Api.Core.Scanning;
using Coordina.Api.Modules.Docs.Application;

namespace Coordina.Api.Modules.Docs.Infrastructure;

/// <summary>Every minute, scans the files waiting for the antivirus and removes those no page shows.</summary>
internal sealed class DocFileUpkeepWorker(
  IServiceScopeFactory scopes,
  TimeProvider clock,
  ILogger<DocFileUpkeepWorker> logger) : PeriodicWorker(TimeSpan.FromMinutes(1), scopes, clock, logger)
{
  protected override async Task RunAsync(CancellationToken stoppingToken)
  {
    await TryAsync(ScanAsync, stoppingToken);
    await TryAsync(SweepAsync, stoppingToken);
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
}
