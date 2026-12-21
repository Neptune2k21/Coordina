using Coordina.Api.Core.Hosting;

namespace Coordina.Api.Core.Scanning;

/// <summary>Which antivirus checks uploaded files, bound from <c>FileScanning</c>.</summary>
internal sealed class FileScanningOptions
{
  public const string SectionName = "FileScanning";

  /// <summary>
  /// No default outside development: a server must say it scans files, or say
  /// it chose not to, rather than run unprotected without anyone knowing.
  /// </summary>
  public FileScanningProvider? Provider { get; init; }

  public string Host { get; init; } = "localhost";

  public int Port { get; init; } = 3310;

  public int TimeoutSeconds { get; init; } = 60;

  /// <summary>
  /// Files are scanned again after this many days, since antivirus signatures
  /// learn new threats after a file came in. 0 scans each file once.
  /// </summary>
  public int RescanDays { get; init; } = 7;

  public static FileScanningOptions FromConfiguration(IConfiguration configuration, IHostEnvironment environment)
  {
    var options = configuration.GetSection(SectionName).Get<FileScanningOptions>() ?? new FileScanningOptions();

    if (options.Provider is null
      && !environment.IsDevelopment()
      && !environment.IsEnvironment(CoreHostingExtensions.TestingEnvironment))
    {
      throw new InvalidOperationException(
        "Set FileScanning:Provider to ClamAv, with FileScanning:Host, or to None to accept files without scanning them.");
    }

    if (options.TimeoutSeconds < 1 || options.RescanDays < 0)
    {
      throw new InvalidOperationException(
        "FileScanning needs a TimeoutSeconds of at least 1 and a RescanDays of at least 0.");
    }

    return options;
  }
}

internal enum FileScanningProvider
{
  None,
  ClamAv
}
