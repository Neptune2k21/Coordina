using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Bytes stored for a project and by a user, each stored file counted once.</summary>
internal sealed record DocFileUsage(long ProjectBytes, long UserBytes);

/// <summary>A file no page shows: its page is gone or dropped it, or its upload never finished.</summary>
internal sealed record UnusedDocFile(Guid Id, Guid ProjectId, string StorageKey);

/// <summary>Before when a file on no page, and one its page no longer shows, may be removed.</summary>
internal sealed record UnusedDocFileLimits(DateTimeOffset DetachedBefore, DateTimeOffset UnusedBefore);

/// <summary>What is known about the files of pages; their bytes live in the file storage.</summary>
internal interface IDocFileStore
{
  /// <summary>Records a file before its bytes are stored, on no page yet.</summary>
  Task ReserveAsync(DocFile file, CancellationToken cancellationToken);

  /// <summary>
  /// Puts a reserved file on its page with its scan, once its bytes are stored.
  /// It counts as unused until the page is saved with it.
  /// </summary>
  Task AttachAsync(DocFile file, DateTimeOffset attachedAt, CancellationToken cancellationToken);

  /// <summary>Adds files whose bytes are already stored, such as the copies of a duplicated page.</summary>
  Task InsertAsync(IReadOnlyCollection<DocFile> files, CancellationToken cancellationToken);

  Task<DocFile?> FindAsync(Guid projectId, Guid pageId, Guid fileId, CancellationToken cancellationToken);

  Task<IReadOnlyList<DocFile>> ListAsync(IReadOnlyCollection<Guid> pageIds, CancellationToken cancellationToken);

  /// <summary>What is used now, with the uploads under way since <paramref name="uploadingSince"/>.</summary>
  Task<DocFileUsage> GetUsageAsync(
    Guid projectId,
    Guid userId,
    DateTimeOffset uploadingSince,
    CancellationToken cancellationToken);

  /// <summary>Notes which files of a page it shows now, and since when it no longer shows the others.</summary>
  Task TrackUseAsync(
    Guid pageId,
    IReadOnlyCollection<Guid> usedIds,
    DateTimeOffset savedAt,
    CancellationToken cancellationToken);

  Task<IReadOnlyList<UnusedDocFile>> ListUnusedAsync(
    UnusedDocFileLimits limits,
    int count,
    CancellationToken cancellationToken);

  /// <summary>Deletes a file unless it is used again since it was listed; false then.</summary>
  Task<bool> DeleteUnusedAsync(Guid fileId, UnusedDocFileLimits limits, CancellationToken cancellationToken);

  /// <summary>Storage keys never scanned, then those last scanned before a time. Infected files are done with.</summary>
  Task<IReadOnlyList<string>> ListToScanAsync(DateTimeOffset before, int count, CancellationToken cancellationToken);

  /// <summary>Records a scan on every file sharing the stored bytes.</summary>
  Task RecordScanAsync(
    string storageKey,
    DocFileScanStatus status,
    string? threat,
    DateTimeOffset scannedAt,
    CancellationToken cancellationToken);

  /// <summary>Whether a file still uses the stored bytes.</summary>
  Task<bool> IsStorageKeyUsedAsync(string storageKey, CancellationToken cancellationToken);

  Task DeleteAsync(Guid fileId, CancellationToken cancellationToken);
}
