using Coordina.Api.Core.Background;
using Coordina.Api.Modules.Boards.Application;

namespace Coordina.Api.Modules.Boards.Infrastructure;

/// <summary>
/// Records the forecasts of every board once a day. It looks every hour, so a
/// server that was down at midnight still records the day.
/// </summary>
internal sealed class ForecastSnapshotWorker(
  IServiceScopeFactory scopes,
  TimeProvider clock,
  ILogger<ForecastSnapshotWorker> logger) : PeriodicWorker(TimeSpan.FromHours(1), scopes, clock, logger)
{
  protected override async Task RunAsync(CancellationToken stoppingToken)
  {
    Guid? last = Guid.Empty;

    while (last is { } after)
    {
      last = await InScopeAsync<ForecastSnapshotRecorder, Guid?>(
        recorder => recorder.RecordAsync(after, stoppingToken));
    }
  }
}
