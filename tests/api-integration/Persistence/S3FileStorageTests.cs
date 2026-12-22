using System.Text;
using Coordina.Api.Core.Storage;

namespace Coordina.Api.Integration.Tests.Persistence;

/// <summary>
/// The S3 driver against an S3-compatible server (s3mock in
/// docker/compose.test.yml), as the API talks to OVHcloud, AWS or R2.
/// </summary>
public sealed class S3FileStorageTests
{
  private static readonly FileStorageOptions Options = new()
  {
    Provider = FileStorageProvider.S3,
    S3 = new S3StorageOptions
    {
      ServiceUrl = $"http://127.0.0.1:{Environment.GetEnvironmentVariable("S3_TEST_PORT") ?? "9190"}",
      Bucket = "coordina-test",
      AccessKey = "test",
      SecretKey = "test",
    },
  };

  private readonly S3FileStorage _storage = new(S3FileStorage.CreateClient(Options.S3), Options);

  [Fact]
  public async Task AFile_IsSavedReadAndDeleted()
  {
    var key = $"docs/{Guid.NewGuid():N}/{Guid.NewGuid():N}";
    var bytes = Encoding.UTF8.GetBytes("checkout spec");

    await _storage.SaveAsync(key, new MemoryStream(bytes), "text/plain", CancellationToken.None);
    await using (var read = await _storage.OpenAsync(key, CancellationToken.None))
    {
      using var copy = new MemoryStream();
      await read!.CopyToAsync(copy);
      Assert.Equal(bytes, copy.ToArray());
    }

    await _storage.DeleteAsync(key, CancellationToken.None);

    Assert.Null(await _storage.OpenAsync(key, CancellationToken.None));
  }

  [Fact]
  public async Task AMissingFile_ReadsAsNothing() =>
    Assert.Null(await _storage.OpenAsync($"docs/missing/{Guid.NewGuid():N}", CancellationToken.None));
}
