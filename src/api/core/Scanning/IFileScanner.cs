namespace Coordina.Api.Core.Scanning;

/// <summary>Looks for viruses in a file's contents.</summary>
internal interface IFileScanner
{
  /// <summary>Whether files are scanned at all; when not, nobody waits for a verdict.</summary>
  bool IsEnabled { get; }

  /// <summary>Scans from the stream's position. Never throws because the scanner is down: that is a verdict.</summary>
  Task<FileScan> ScanAsync(Stream content, CancellationToken cancellationToken);
}

/// <summary>What a scan found, with the threat's name when infected.</summary>
internal sealed record FileScan(FileScanVerdict Verdict, string? Threat = null);

internal enum FileScanVerdict
{
  Clean,
  Infected,

  /// <summary>The scanner did not answer, so nothing is known about the file.</summary>
  Unavailable
}
