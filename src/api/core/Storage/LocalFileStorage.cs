namespace Coordina.Api.Core.Storage;

/// <summary>Files in a folder on the API's disk, such as a Docker volume.</summary>
internal sealed class LocalFileStorage(FileStorageOptions options) : IFileStorage
{
  public async Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(content);

    var path = PathOf(key);
    Directory.CreateDirectory(Path.GetDirectoryName(path)!);

    // Written aside, then moved in place, so a reader never sees half a file.
    var partial = $"{path}.{Guid.NewGuid():N}.partial";

    try
    {
      await using (var file = new FileStream(partial, NewFile()))
      {
        await content.CopyToAsync(file, cancellationToken);
      }

      File.Move(partial, path, overwrite: true);
    }
    catch
    {
      File.Delete(partial);
      throw;
    }
  }

  public Task<Stream?> OpenAsync(string key, CancellationToken cancellationToken)
  {
    var path = PathOf(key);
    Stream? stream = File.Exists(path)
      ? new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81_920, useAsync: true)
      : null;
    return Task.FromResult(stream);
  }

  public Task DeleteAsync(string key, CancellationToken cancellationToken)
  {
    var path = PathOf(key);

    // File.Delete ignores a missing file but not a missing folder.
    if (File.Exists(path))
    {
      File.Delete(path);
    }

    return Task.CompletedTask;
  }

  // Only the API's own user may read what is stored, and nobody may run it.
  private static FileStreamOptions NewFile()
  {
    var file = new FileStreamOptions { Mode = FileMode.CreateNew, Access = FileAccess.Write, Options = FileOptions.Asynchronous };

    if (!OperatingSystem.IsWindows())
    {
      file.UnixCreateMode = UnixFileMode.UserRead | UnixFileMode.UserWrite;
    }

    return file;
  }

  /// <summary>The file's path, refusing any key that would leave the storage folder.</summary>
  private string PathOf(string key)
  {
    ArgumentException.ThrowIfNullOrWhiteSpace(key);

    var root = Path.GetFullPath(options.LocalPath);
    var path = Path.GetFullPath(Path.Combine(root, key));

    return path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal)
      ? path
      : throw new ArgumentException("A storage key stays inside the storage folder.", nameof(key));
  }
}
