using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace Coordina.Api.Core.Storage;

/// <summary>Files in an S3-compatible bucket.</summary>
internal sealed class S3FileStorage(IAmazonS3 client, FileStorageOptions options) : IFileStorage
{
  private string Bucket => options.S3.Bucket;

  public async Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken) =>
    await client.PutObjectAsync(
      new PutObjectRequest
      {
        BucketName = Bucket,
        Key = key,
        InputStream = content,
        ContentType = contentType,
        AutoCloseStream = false,
      },
      cancellationToken);

  public async Task<Stream?> OpenAsync(string key, CancellationToken cancellationToken)
  {
    try
    {
      var response = await client.GetObjectAsync(Bucket, key, cancellationToken);
      return response.ResponseStream;
    }
    catch (AmazonS3Exception exception) when (exception.StatusCode == HttpStatusCode.NotFound)
    {
      return null;
    }
  }

  public async Task DeleteAsync(string key, CancellationToken cancellationToken) =>
    await client.DeleteObjectAsync(Bucket, key, cancellationToken);

  /// <summary>A client for the configured provider, with its keys when given.</summary>
  public static IAmazonS3 CreateClient(S3StorageOptions s3)
  {
    ArgumentNullException.ThrowIfNull(s3);

    var config = new AmazonS3Config
    {
      ForcePathStyle = s3.ForcePathStyle,
      AuthenticationRegion = s3.Region,
    };

    if (string.IsNullOrWhiteSpace(s3.ServiceUrl))
    {
      config.RegionEndpoint = Amazon.RegionEndpoint.GetBySystemName(s3.Region);
    }
    else
    {
      config.ServiceURL = s3.ServiceUrl;
    }

    return string.IsNullOrWhiteSpace(s3.AccessKey)
      ? new AmazonS3Client(config)
      : new AmazonS3Client(new BasicAWSCredentials(s3.AccessKey, s3.SecretKey), config);
  }
}
