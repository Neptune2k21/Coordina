namespace Coordina.Api.Core.Storage;

/// <summary>Where uploaded files live: a local folder (the default) or an S3-compatible bucket.</summary>
internal sealed class FileStorageOptions
{
  public const string SectionName = "Storage";

  public FileStorageProvider Provider { get; init; } = FileStorageProvider.Local;

  /// <summary>The folder for <see cref="FileStorageProvider.Local"/>, relative to the API's content root.</summary>
  public string LocalPath { get; init; } = "data/files";

  /// <summary>The largest file accepted, in bytes. 25 MB unless configured.</summary>
  public long MaxFileBytes { get; init; } = 25 * 1024 * 1024;

  /// <summary>What the files of one project may take together, in bytes. 2 GB unless configured.</summary>
  public long MaxProjectBytes { get; init; } = 2L * 1024 * 1024 * 1024;

  /// <summary>
  /// What one user may store across every project, in bytes. 5 GB unless
  /// configured. Without it, creating projects would get around the limit of each.
  /// </summary>
  public long MaxUserBytes { get; init; } = 5L * 1024 * 1024 * 1024;

  public S3StorageOptions S3 { get; init; } = new();

  public static FileStorageOptions FromConfiguration(IConfiguration configuration, IHostEnvironment environment)
  {
    var options = configuration.GetSection(SectionName).Get<FileStorageOptions>() ?? new FileStorageOptions();
    var localPath = Path.IsPathRooted(options.LocalPath)
      ? options.LocalPath
      : Path.Combine(environment.ContentRootPath, options.LocalPath);

    if (options.Provider == FileStorageProvider.S3 && string.IsNullOrWhiteSpace(options.S3.Bucket))
    {
      throw new InvalidOperationException("Storage:S3:Bucket is required when Storage:Provider is S3.");
    }

    if (options.MaxFileBytes < 1 || options.MaxProjectBytes < 1 || options.MaxUserBytes < 1)
    {
      throw new InvalidOperationException(
        "Storage:MaxFileBytes, Storage:MaxProjectBytes and Storage:MaxUserBytes must be at least 1.");
    }

    return new FileStorageOptions
    {
      Provider = options.Provider,
      LocalPath = Path.GetFullPath(localPath),
      MaxFileBytes = options.MaxFileBytes,
      MaxProjectBytes = options.MaxProjectBytes,
      MaxUserBytes = options.MaxUserBytes,
      S3 = options.S3,
    };
  }
}

internal enum FileStorageProvider
{
  Local,
  S3
}

/// <summary>An S3-compatible bucket: AWS, OVHcloud, Cloudflare R2, MinIO…</summary>
internal sealed class S3StorageOptions
{
  /// <summary>The service's address for providers other than AWS, such as https://s3.gra.io.cloud.ovh.net.</summary>
  public string? ServiceUrl { get; init; }

  public string Region { get; init; } = "us-east-1";

  public string Bucket { get; init; } = string.Empty;

  public string? AccessKey { get; init; }

  public string? SecretKey { get; init; }

  /// <summary>Addresses the bucket in the path, as most providers other than AWS expect.</summary>
  public bool ForcePathStyle { get; init; } = true;
}
