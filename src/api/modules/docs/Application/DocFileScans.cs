using Coordina.Api.Core.Scanning;
using Coordina.Api.Core.Storage;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// Scans stored files: those that came in while the antivirus was down, and
/// the others again from time to time, as it learns about new threats.
/// </summary>
internal sealed class DocFileScans(
  IDocFileStore files,
  IFileStorage storage,
  IFileScanner scanner,
  FileScanningOptions options,
  TimeProvider clock)
{
  private const int BatchSize = 100;

  /// <summary>The storage keys to scan now, those never scanned first.</summary>
  public async Task<IReadOnlyList<string>> ListAsync(CancellationToken cancellationToken) =>
    scanner.IsEnabled
      ? await files.ListToScanAsync(
        options.RescanDays == 0 ? DateTimeOffset.MinValue : clock.GetUtcNow().AddDays(-options.RescanDays),
        BatchSize,
        cancellationToken)
      : [];

  /// <summary>Scans one stored file and records the verdict; the bytes of an infected one are removed.</summary>
  public async Task<FileScanVerdict> ScanAsync(string storageKey, CancellationToken cancellationToken)
  {
    await using var content = await storage.OpenAsync(storageKey, cancellationToken);

    if (content is null)
    {
      // Nothing to scan, and nothing to open either: look again next time.
      await files.RecordScanAsync(storageKey, DocFileScanStatus.Pending, null, clock.GetUtcNow(), cancellationToken);
      return FileScanVerdict.Clean;
    }

    var scan = await scanner.ScanAsync(content, cancellationToken);

    if (scan.Verdict != FileScanVerdict.Unavailable)
    {
      await files.RecordScanAsync(
        storageKey,
        StatusOf(scan),
        DocFileRules.CleanThreat(scan.Threat),
        clock.GetUtcNow(),
        cancellationToken);
    }

    if (scan.Verdict == FileScanVerdict.Infected)
    {
      await storage.DeleteAsync(storageKey, cancellationToken);
    }

    return scan.Verdict;
  }

  public static DocFileScanStatus StatusOf(FileScan scan)
  {
    ArgumentNullException.ThrowIfNull(scan);

    return scan.Verdict switch
    {
      FileScanVerdict.Clean => DocFileScanStatus.Clean,
      FileScanVerdict.Infected => DocFileScanStatus.Infected,
      _ => DocFileScanStatus.Pending
    };
  }
}
