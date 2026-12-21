using Coordina.Api.Core.Storage;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// Removes the files no page shows any more. Deleting a page, its project or
/// its workspace only detaches its files in the same transaction, so whatever
/// deleted them, nothing stays stored unseen.
/// </summary>
internal sealed class DocFileSweeper(
  IDocFileStore files,
  IDocPageStore pages,
  IFileStorage storage,
  TimeProvider clock)
{
  private const int BatchSize = 1000;

  public Task<IReadOnlyList<UnusedDocFile>> ListAsync(CancellationToken cancellationToken) =>
    files.ListUnusedAsync(Limits(), BatchSize, cancellationToken);

  // Under the project's lock, so a page being duplicated cannot start sharing
  // these bytes between the check and their removal. When the storage fails,
  // the transaction brings the file back for the next time.
  public Task RemoveAsync(UnusedDocFile file, CancellationToken cancellationToken) =>
    pages.RunExclusiveAsync(
      file.ProjectId,
      async token =>
      {
        if (await files.DeleteUnusedAsync(file.Id, Limits(), token)
          && !await files.IsStorageKeyUsedAsync(file.StorageKey, token))
        {
          await storage.DeleteAsync(file.StorageKey, token);
        }

        return true;
      },
      cancellationToken);

  private UnusedDocFileLimits Limits()
  {
    var now = clock.GetUtcNow();
    return new UnusedDocFileLimits(now - DocFileRules.DetachedLifetime, now - DocFileRules.UnusedLifetime);
  }
}
