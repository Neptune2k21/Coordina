namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>What the antivirus said about a file.</summary>
internal enum DocFileScanStatus
{
  /// <summary>Not scanned yet; nobody can open it while the server scans files.</summary>
  Pending,

  Clean,

  /// <summary>A virus was found. The bytes are gone; what is known of the file stays.</summary>
  Infected
}
