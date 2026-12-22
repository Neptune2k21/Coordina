using Amazon.S3;

namespace Coordina.Api.Core.Storage;

internal static class StorageServiceCollectionExtensions
{
  /// <summary>Registers the file storage the configuration names (<c>Storage:Provider</c>).</summary>
  public static IServiceCollection AddFileStorage(
    this IServiceCollection services,
    IConfiguration configuration,
    IHostEnvironment environment)
  {
    services.AddSingleton(FileStorageOptions.FromConfiguration(configuration, environment));
    services.AddSingleton<IAmazonS3>(provider =>
      S3FileStorage.CreateClient(provider.GetRequiredService<FileStorageOptions>().S3));
    services.AddSingleton<IFileStorage>(provider =>
    {
      var options = provider.GetRequiredService<FileStorageOptions>();
      return options.Provider == FileStorageProvider.S3
        ? new S3FileStorage(provider.GetRequiredService<IAmazonS3>(), options)
        : new LocalFileStorage(options);
    });

    return services;
  }
}
