using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Search;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A page to add, with its place already decided and its document, if any, as JSON.</summary>
internal sealed record DocPageInsert(
  Guid Id,
  Guid? ParentId,
  DocPageKind Kind,
  string Title,
  string? Icon,
  string? Cover,
  DocPageWidth Width,
  DocPageAccess Access,
  int Position,
  string? Content);

internal interface IDocPageStore
{
  /// <summary>
  /// Runs <paramref name="action"/> while no other tree change of the project
  /// runs, so positions read and written stay consistent.
  /// </summary>
  Task<T> RunExclusiveAsync<T>(
    Guid projectId,
    Func<CancellationToken, Task<T>> action,
    CancellationToken cancellationToken);

  Task<DocTree> LoadTreeAsync(Guid projectId, CancellationToken cancellationToken);

  /// <summary>These pages and the ones above them, which decide who may see them.</summary>
  Task<DocTree> LoadPathsAsync(IReadOnlyCollection<Guid> pageIds, CancellationToken cancellationToken);

  /// <summary>The live pages of these projects whose title may match, the closest first, then the latest changed. Folders are left out.</summary>
  Task<IReadOnlyList<Guid>> FindIdsByTitleAsync(
    IReadOnlyCollection<Guid> projectIds,
    NameQuery query,
    int limit,
    CancellationToken cancellationToken);

  Task<DocPage?> FindAsync(Guid projectId, Guid pageId, CancellationToken cancellationToken);

  Task<string?> FindContentAsync(Guid pageId, CancellationToken cancellationToken);

  Task<IReadOnlyDictionary<Guid, string>> FindContentsAsync(
    IReadOnlyCollection<Guid> pageIds,
    CancellationToken cancellationToken);

  Task InsertAsync(
    Guid projectId,
    IReadOnlyCollection<DocPageInsert> pages,
    IReadOnlyCollection<DocPlacement> shifts,
    Guid userId,
    DateTimeOffset createdAt,
    CancellationToken cancellationToken);

  Task PlaceAsync(IReadOnlyCollection<DocPlacement> placements, CancellationToken cancellationToken);

  Task UpdateDetailsAsync(
    Guid pageId,
    string title,
    string? icon,
    string? cover,
    DocPageWidth width,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken);

  /// <summary>Saves the document unless it changed since <paramref name="baseRevision"/>; false then.</summary>
  Task<bool> SaveContentAsync(
    Guid pageId,
    string content,
    int baseRevision,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken);

  Task TrashAsync(
    IReadOnlyCollection<Guid> pageIds,
    Guid trashedWithId,
    IReadOnlyCollection<DocPlacement> gap,
    DateTimeOffset trashedAt,
    CancellationToken cancellationToken);

  Task RestoreAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<DocPlacement> placements,
    CancellationToken cancellationToken);

  /// <summary>Deletes pages for good; <paramref name="detached"/> pages move to the top level first.</summary>
  Task DeleteAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<Guid> detached,
    CancellationToken cancellationToken);

  /// <summary>The pages of these projects the user is invited to, with what they may do.</summary>
  Task<IReadOnlyDictionary<Guid, DocPermission>> ListUserGrantsAsync(
    IReadOnlyCollection<Guid> projectIds,
    Guid userId,
    CancellationToken cancellationToken);

  Task<IReadOnlyList<DocPageGrant>> ListGrantsAsync(Guid pageId, CancellationToken cancellationToken);

  /// <summary>Sets a page's general access and replaces the people invited to it.</summary>
  Task SaveSharingAsync(
    Guid pageId,
    DocPageAccess access,
    IReadOnlyCollection<DocPageGrant> grants,
    Guid userId,
    DateTimeOffset updatedAt,
    CancellationToken cancellationToken);

  /// <summary>Removes a user's invitations to the pages of a workspace's projects.</summary>
  Task RemoveGrantsAsync(Guid workspaceId, Guid userId, CancellationToken cancellationToken);

  Task SetFavouriteAsync(
    Guid userId,
    Guid pageId,
    bool isFavourite,
    DateTimeOffset at,
    CancellationToken cancellationToken);

  Task<IReadOnlyList<Guid>> ListFavouriteIdsAsync(
    Guid userId,
    Guid projectId,
    CancellationToken cancellationToken);

  Task RecordVisitAsync(
    Guid userId,
    Guid pageId,
    DateTimeOffset visitedAt,
    CancellationToken cancellationToken);

  /// <summary>The live pages of these projects the user opened, the latest first.</summary>
  Task<IReadOnlyList<Guid>> ListRecentIdsAsync(
    Guid userId,
    IReadOnlyCollection<Guid> projectIds,
    int limit,
    CancellationToken cancellationToken);
}
