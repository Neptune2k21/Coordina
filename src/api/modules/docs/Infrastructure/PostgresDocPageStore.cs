using Coordina.Api.Core.Persistence;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Search;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class PostgresDocPageStore(CoordinaDbContext dbContext, IDocReferenceStore references) : IDocPageStore
{
  private DbSet<DocPageEntity> Pages => dbContext.Set<DocPageEntity>();

  private DbSet<DocPageFavouriteEntity> Favourites => dbContext.Set<DocPageFavouriteEntity>();

  private DbSet<DocPageVisitEntity> Visits => dbContext.Set<DocPageVisitEntity>();

  private DbSet<DocPageGrantEntity> Grants => dbContext.Set<DocPageGrantEntity>();

  public Task<T> RunExclusiveAsync<T>(
    Guid projectId,
    Func<CancellationToken, Task<T>> action,
    CancellationToken cancellationToken) =>
    dbContext.RunExclusiveAsync("docs", projectId, action, cancellationToken);

  public async Task<DocTree> LoadTreeAsync(Guid projectId, CancellationToken cancellationToken) =>
    new(await Select(Pages.AsNoTracking().Where(page => page.ProjectId == projectId))
      .ToArrayAsync(cancellationToken));

  public async Task<DocTree> LoadPathsAsync(
    IReadOnlyCollection<Guid> pageIds,
    CancellationToken cancellationToken)
  {
    var ids = pageIds.ToArray();

    return new(await Select(Pages
        .FromSql($"""
          SELECT * FROM doc_pages WHERE id IN (
            WITH RECURSIVE path AS (
              SELECT id, parent_id FROM doc_pages WHERE id = ANY ({ids})
              UNION
              SELECT above.id, above.parent_id FROM doc_pages above JOIN path ON above.id = path.parent_id
            )
            SELECT id FROM path
          )
          """)
        .AsNoTracking())
      .ToArrayAsync(cancellationToken));
  }

  public async Task<IReadOnlyList<Guid>> FindIdsByTitleAsync(
    IReadOnlyCollection<Guid> projectIds,
    NameQuery query,
    int limit,
    CancellationToken cancellationToken) =>
    await Pages
      .Where(page => projectIds.Contains(page.ProjectId)
        && page.TrashedAt == null
        && page.Kind == DocPageKind.Page)
      .WhereNameMatches(page => page.Title, query)
      .ThenByDescending(page => page.UpdatedAt)
      .ThenBy(page => page.Id)
      .Take(limit)
      .Select(page => page.Id)
      .ToArrayAsync(cancellationToken);

  public async Task<DocPage?> FindAsync(Guid projectId, Guid pageId, CancellationToken cancellationToken) =>
    await Select(Pages.AsNoTracking().Where(page => page.ProjectId == projectId && page.Id == pageId))
      .SingleOrDefaultAsync(cancellationToken);

  public async Task<string?> FindContentAsync(Guid pageId, CancellationToken cancellationToken) =>
    await Pages
      .Where(page => page.Id == pageId)
      .Select(page => page.Content)
      .SingleOrDefaultAsync(cancellationToken);

  public async Task<IReadOnlyDictionary<Guid, string>> FindContentsAsync(
    IReadOnlyCollection<Guid> pageIds,
    CancellationToken cancellationToken) =>
    await Pages
      .Where(page => pageIds.Contains(page.Id) && page.Content != null)
      .ToDictionaryAsync(page => page.Id, page => page.Content!, cancellationToken);

  public async Task InsertAsync(
    Guid projectId,
    IReadOnlyCollection<DocPageInsert> pages,
    IReadOnlyCollection<DocPlacement> shifts,
    Guid userId,
    DateTimeOffset createdAt,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(pages);

    await PlaceAsync(shifts, cancellationToken);

    Pages.AddRange(pages.Select(page =>
      NewPage(projectId, page, DocTextReader.Read(page.Content), userId, createdAt)));

    await dbContext.SaveChangesAsync(cancellationToken);

    foreach (var page in pages)
    {
      await references.ReplaceAsync(page.Id, DocReferences.Of(page.Content), cancellationToken);
    }
  }

  public async Task PlaceAsync(IReadOnlyCollection<DocPlacement> placements, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(placements);

    foreach (var placement in placements)
    {
      await Pages
        .Where(page => page.Id == placement.PageId)
        .ExecuteUpdateAsync(setters => setters
          .SetProperty(page => page.ParentId, placement.ParentId)
          .SetProperty(page => page.Position, placement.Position),
          cancellationToken);
    }
  }

  public async Task UpdateDetailsAsync(
    Guid pageId,
    string title,
    string? icon,
    string? cover,
    DocPageWidth width,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken) =>
    await Pages
      .Where(page => page.Id == pageId)
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(page => page.Title, title)
        .SetProperty(page => page.Icon, icon)
        .SetProperty(page => page.Cover, cover)
        .SetProperty(page => page.Width, width)
        .SetProperty(page => page.UpdatedById, userId)
        .SetProperty(page => page.UpdatedAt, updatedAt),
        cancellationToken);

  public async Task<bool> SaveContentAsync(
    Guid pageId,
    string content,
    int baseRevision,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken)
  {
    await using var transaction = dbContext.Database.CurrentTransaction is null
      ? await dbContext.Database.BeginTransactionAsync(cancellationToken)
      : null;

    var text = DocTextReader.Read(content);

    // Until the transaction ends the page's row is held, so what two saves
    // mention is indexed in the order they were saved.
    var saved = await Pages
      .Where(page => page.Id == pageId && page.Revision == baseRevision)
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(page => page.Content, content)
        .SetProperty(page => page.Headings, text.Headings)
        .SetProperty(page => page.Body, text.Body)
        .SetProperty(page => page.Revision, baseRevision + 1)
        .SetProperty(page => page.UpdatedById, userId)
        .SetProperty(page => page.UpdatedAt, updatedAt),
        cancellationToken);

    if (saved == 1)
    {
      await references.ReplaceAsync(pageId, DocReferences.Of(content), cancellationToken);
    }

    if (transaction is not null)
    {
      await transaction.CommitAsync(cancellationToken);
    }

    return saved == 1;
  }

  public async Task TrashAsync(
    IReadOnlyCollection<Guid> pageIds,
    Guid trashedWithId,
    IReadOnlyCollection<DocPlacement> gap,
    DateTimeOffset trashedAt,
    CancellationToken cancellationToken)
  {
    await PlaceAsync(gap, cancellationToken);
    await Pages
      .Where(page => pageIds.Contains(page.Id))
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(page => page.TrashedAt, trashedAt)
        .SetProperty(page => page.TrashedWithId, trashedWithId),
        cancellationToken);
  }

  public async Task RestoreAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<DocPlacement> placements,
    CancellationToken cancellationToken)
  {
    await Pages
      .Where(page => pageIds.Contains(page.Id))
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(page => page.TrashedAt, (DateTimeOffset?)null)
        .SetProperty(page => page.TrashedWithId, (Guid?)null),
        cancellationToken);
    await PlaceAsync(placements, cancellationToken);
  }

  public async Task DeleteAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<Guid> detached,
    CancellationToken cancellationToken)
  {
    await Pages
      .Where(page => detached.Contains(page.Id))
      .ExecuteUpdateAsync(setters => setters.SetProperty(page => page.ParentId, (Guid?)null), cancellationToken);
    await Pages
      .Where(page => pageIds.Contains(page.Id))
      .ExecuteDeleteAsync(cancellationToken);
  }

  public async Task<IReadOnlyDictionary<Guid, DocPermission>> ListUserGrantsAsync(
    IReadOnlyCollection<Guid> projectIds,
    Guid userId,
    CancellationToken cancellationToken) =>
    await Grants
      .Where(grant => grant.UserId == userId && projectIds.Contains(grant.Page!.ProjectId))
      .ToDictionaryAsync(grant => grant.PageId, grant => grant.Permission, cancellationToken);

  public async Task<IReadOnlyList<DocPageGrant>> ListGrantsAsync(Guid pageId, CancellationToken cancellationToken) =>
    await Grants
      .Where(grant => grant.PageId == pageId)
      .OrderBy(grant => grant.CreatedAt)
      .Select(grant => new DocPageGrant(grant.UserId, grant.Permission))
      .ToArrayAsync(cancellationToken);

  public async Task SaveSharingAsync(
    Guid pageId,
    DocPageAccess access,
    IReadOnlyCollection<DocPageGrant> grants,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(grants);

    await using var transaction = dbContext.Database.CurrentTransaction is null
      ? await dbContext.Database.BeginTransactionAsync(cancellationToken)
      : null;

    await Pages
      .Where(page => page.Id == pageId)
      .ExecuteUpdateAsync(setters => setters
        .SetProperty(page => page.Access, access)
        .SetProperty(page => page.UpdatedById, userId)
        .SetProperty(page => page.UpdatedAt, updatedAt),
        cancellationToken);
    await Grants.Where(grant => grant.PageId == pageId).ExecuteDeleteAsync(cancellationToken);

    Grants.AddRange(grants.Select(grant => new DocPageGrantEntity
    {
      PageId = pageId,
      UserId = grant.UserId,
      Permission = grant.Permission,
      CreatedAt = updatedAt
    }));
    await dbContext.SaveChangesAsync(cancellationToken);

    if (transaction is not null)
    {
      await transaction.CommitAsync(cancellationToken);
    }
  }

  public async Task RemoveGrantsAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken) =>
    await Grants
      .Where(grant => grant.UserId == userId && grant.Page!.Project!.WorkspaceId == workspaceId)
      .ExecuteDeleteAsync(cancellationToken);

  public async Task SetFavouriteAsync(
    Guid userId,
    Guid pageId,
    bool isFavourite,
    DateTimeOffset at,
    CancellationToken cancellationToken)
  {
    if (!isFavourite)
    {
      await Favourites
        .Where(favourite => favourite.UserId == userId && favourite.PageId == pageId)
        .ExecuteDeleteAsync(cancellationToken);
      return;
    }

    await dbContext.Database.ExecuteSqlAsync(
      $"""
      INSERT INTO doc_page_favourites (user_id, page_id, created_at)
      VALUES ({userId}, {pageId}, {at})
      ON CONFLICT (user_id, page_id) DO NOTHING
      """,
      cancellationToken);
  }

  public async Task<IReadOnlyList<Guid>> ListFavouriteIdsAsync(
    Guid userId,
    Guid projectId,
    CancellationToken cancellationToken) =>
    await Favourites
      .Where(favourite => favourite.UserId == userId
        && favourite.Page!.ProjectId == projectId
        && favourite.Page.TrashedAt == null)
      .OrderBy(favourite => favourite.CreatedAt)
      .Select(favourite => favourite.PageId)
      .ToArrayAsync(cancellationToken);

  public async Task RecordVisitAsync(
    Guid userId,
    Guid pageId,
    DateTimeOffset visitedAt,
    CancellationToken cancellationToken) =>
    await dbContext.Database.ExecuteSqlAsync(
      $"""
      INSERT INTO doc_page_visits (user_id, page_id, visited_at)
      VALUES ({userId}, {pageId}, {visitedAt})
      ON CONFLICT (user_id, page_id) DO UPDATE SET visited_at = EXCLUDED.visited_at
      """,
      cancellationToken);

  public async Task<IReadOnlyList<Guid>> ListRecentIdsAsync(
    Guid userId,
    IReadOnlyCollection<Guid> projectIds,
    int limit,
    CancellationToken cancellationToken) =>
    await Visits
      .Where(visit => visit.UserId == userId
        && projectIds.Contains(visit.Page!.ProjectId)
        && visit.Page.TrashedAt == null)
      .OrderByDescending(visit => visit.VisitedAt)
      .Take(limit)
      .Select(visit => visit.PageId)
      .ToArrayAsync(cancellationToken);

  private static DocPageEntity NewPage(
    Guid projectId,
    DocPageInsert page,
    DocText text,
    Guid userId,
    DateTimeOffset createdAt) =>
    new()
    {
      Id = page.Id,
      ProjectId = projectId,
      ParentId = page.ParentId,
      Kind = page.Kind,
      Title = page.Title,
      Icon = page.Icon,
      Cover = page.Cover,
      Width = page.Width,
      Access = page.Access,
      Position = page.Position,
      Revision = 1,
      Content = page.Content,
      Headings = text.Headings,
      Body = text.Body,
      CreatedById = userId,
      CreatedAt = createdAt,
      UpdatedById = userId,
      UpdatedAt = createdAt
    };

  private static IQueryable<DocPage> Select(IQueryable<DocPageEntity> pages) =>
    pages.Select(page => new DocPage(
      page.Id,
      page.ProjectId,
      page.ParentId,
      page.Kind,
      page.Title,
      page.Icon,
      page.Cover,
      page.Width,
      page.Access,
      page.Position,
      page.Revision,
      page.CreatedById,
      page.CreatedAt,
      page.UpdatedById,
      page.UpdatedAt,
      page.TrashedAt,
      page.TrashedWithId));
}
