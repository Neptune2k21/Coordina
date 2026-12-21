namespace Coordina.Api.Core.Scanning;

internal static class ScanningServiceCollectionExtensions
{
  /// <summary>Registers the antivirus the configuration names (<c>FileScanning:Provider</c>).</summary>
  public static IServiceCollection AddFileScanning(
    this IServiceCollection services,
    IConfiguration configuration,
    IHostEnvironment environment)
  {
    var options = FileScanningOptions.FromConfiguration(configuration, environment);
    services.AddSingleton(options);

    return options.Provider == FileScanningProvider.ClamAv
      ? services.AddSingleton<IFileScanner, ClamAvFileScanner>()
      : services.AddSingleton<IFileScanner, DisabledFileScanner>();
  }
}
