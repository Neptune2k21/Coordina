namespace Coordina.Api.Core.Scanning;

/// <summary>For servers that chose to run without an antivirus.</summary>
internal sealed class DisabledFileScanner : IFileScanner
{
  public bool IsEnabled => false;

  public Task<FileScan> ScanAsync(Stream content, CancellationToken cancellationToken) =>
    Task.FromResult(new FileScan(FileScanVerdict.Unavailable));
}
