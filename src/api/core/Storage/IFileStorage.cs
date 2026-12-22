namespace Coordina.Api.Core.Storage;

/// <summary>
/// Stores file contents by key. Modules keep what a file is (name, type, who
/// may read it) in their own tables; the storage only holds its bytes.
/// </summary>
internal interface IFileStorage
{
  Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken);

  /// <summary>The file's contents, or null when nothing is stored under the key.</summary>
  Task<Stream?> OpenAsync(string key, CancellationToken cancellationToken);

  /// <summary>Removes the file; a key with nothing stored is not an error.</summary>
  Task DeleteAsync(string key, CancellationToken cancellationToken);
}
