using Coordina.Api.Core.Persistence;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class PostgresDocFileStore(CoordinaDbContext dbContext) : IDocFileStore
{
  private DbSet<DocFileEntity> Files => dbContext.Set<DocFileEntity>();

  public async Task ReserveAsync(DocFile file, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(file);

    Files.Add(ToEntity(file, null));
    await dbContext.SaveChangesAsync(cancellationToken);
  }

  public async Task AttachAsync(DocFile file, DateTimeOffset attachedAt, CancellationToken cancellationToken) =>
    await Files
      .Where(entity => entity.Id == file.Id)
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(entity => entity.PageId, file.PageId)
        .SetProperty(entity => entity.ScanStatus, file.ScanStatus)
        .SetProperty(entity => entity.ScannedAt, file.ScannedAt)
        .SetProperty(entity => entity.UnusedSince, attachedAt),
        cancellationToken);

  public async Task InsertAsync(IReadOnlyCollection<DocFile> files, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(files);

    Files.AddRange(files.Select(file => ToEntity(file, file.PageId)));
    await dbContext.SaveChangesAsync(cancellationToken);
  }

  public async Task<DocFile?> FindAsync(Guid projectId, Guid pageId, Guid fileId, CancellationToken cancellationToken) =>
    await Select(Files.Where(file => file.ProjectId == projectId && file.PageId == pageId && file.Id == fileId))
      .SingleOrDefaultAsync(cancellationToken);

  public async Task<IReadOnlyList<DocFile>> ListAsync(
    IReadOnlyCollection<Guid> pageIds,
    CancellationToken cancellationToken) =>
    await Select(Files.Where(file => file.PageId != null && pageIds.Contains(file.PageId.Value)))
      .ToArrayAsync(cancellationToken);

  public async Task<DocFileUsage> GetUsageAsync(
    Guid projectId,
    Guid userId,
    DateTimeOffset uploadingSince,
    CancellationToken cancellationToken)
  {
    var counted = Files.Where(file => file.ScanStatus != DocFileScanStatus.Infected
      && (file.PageId != null || file.CreatedAt > uploadingSince));

    return new DocFileUsage(
      await StoredBytesAsync(counted.Where(file => file.ProjectId == projectId), cancellationToken),
      await StoredBytesAsync(counted.Where(file => file.UploadedById == userId), cancellationToken));
  }

  public async Task TrackUseAsync(
    Guid pageId,
    IReadOnlyCollection<Guid> usedIds,
    DateTimeOffset savedAt,
    CancellationToken cancellationToken)
  {
    var files = Files.Where(file => file.PageId == pageId);

    await files
      .Where(file => file.UnusedSince != null && usedIds.Contains(file.Id))
      .ExecuteUpdateAsync(setters => setters.SetProperty(file => file.UnusedSince, (DateTimeOffset?)null), cancellationToken);
    await files
      .Where(file => file.UnusedSince == null && !usedIds.Contains(file.Id))
      .ExecuteUpdateAsync(setters => setters.SetProperty(file => file.UnusedSince, savedAt), cancellationToken);
  }

  public async Task<IReadOnlyList<UnusedDocFile>> ListUnusedAsync(
    UnusedDocFileLimits limits,
    int count,
    CancellationToken cancellationToken) =>
    await Unused(limits)
      .OrderBy(file => file.CreatedAt)
      .Take(count)
      .Select(file => new UnusedDocFile(file.Id, file.ProjectId, file.StorageKey))
      .ToArrayAsync(cancellationToken);

  public async Task<bool> DeleteUnusedAsync(
    Guid fileId,
    UnusedDocFileLimits limits,
    CancellationToken cancellationToken) =>
    await Unused(limits).Where(file => file.Id == fileId).ExecuteDeleteAsync(cancellationToken) == 1;

  public async Task<bool> IsStorageKeyUsedAsync(string storageKey, CancellationToken cancellationToken) =>
    await Files.AnyAsync(file => file.StorageKey == storageKey, cancellationToken);

  public async Task<IReadOnlyList<string>> ListToScanAsync(
    DateTimeOffset before,
    int count,
    CancellationToken cancellationToken) =>
    await Files
      .Where(file => file.PageId != null
        && file.ScanStatus != DocFileScanStatus.Infected
        && (file.ScannedAt == null || file.ScannedAt < before))
      .GroupBy(file => file.StorageKey)
      .OrderBy(copies => copies.Min(file => file.ScannedAt) != null)
      .ThenBy(copies => copies.Min(file => file.ScannedAt))
      .Select(copies => copies.Key)
      .Take(count)
      .ToArrayAsync(cancellationToken);

  public async Task RecordScanAsync(
    string storageKey,
    DocFileScanStatus status,
    string? threat,
    DateTimeOffset scannedAt,
    CancellationToken cancellationToken) =>
    await Files
      .Where(file => file.StorageKey == storageKey)
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(file => file.ScanStatus, status)
        .SetProperty(file => file.Threat, threat)
        .SetProperty(file => file.ScannedAt, scannedAt),
        cancellationToken);

  public async Task DeleteAsync(Guid fileId, CancellationToken cancellationToken) =>
    await Files.Where(file => file.Id == fileId).ExecuteDeleteAsync(cancellationToken);

  private IQueryable<DocFileEntity> Unused(UnusedDocFileLimits limits) =>
    Files.Where(file => file.PageId == null
      ? file.CreatedAt < limits.DetachedBefore
      : file.UnusedSince < limits.UnusedBefore);

  // The copies of a duplicated page share their bytes, which count once.
  private static Task<long> StoredBytesAsync(IQueryable<DocFileEntity> files, CancellationToken cancellationToken) =>
    files
      .GroupBy(file => file.StorageKey)
      .Select(copies => copies.Max(file => file.Size))
      .SumAsync(cancellationToken);

  private static DocFileEntity ToEntity(DocFile file, Guid? pageId) =>
    new()
    {
      Id = file.Id,
      ProjectId = file.ProjectId,
      PageId = pageId,
      Name = file.Name,
      ContentType = file.ContentType,
      Size = file.Size,
      StorageKey = file.StorageKey,
      UploadedById = file.UploadedById,
      CreatedAt = file.CreatedAt,
      ScanStatus = file.ScanStatus,
      ScannedAt = file.ScannedAt,
      Threat = file.Threat
    };

  private static IQueryable<DocFile> Select(IQueryable<DocFileEntity> files) =>
    files.Select(file => new DocFile(
      file.Id,
      file.ProjectId,
      file.PageId!.Value,
      file.Name,
      file.ContentType,
      file.Size,
      file.StorageKey,
      file.UploadedById,
      file.CreatedAt,
      file.ScanStatus,
      file.ScannedAt,
      file.Threat));
}
