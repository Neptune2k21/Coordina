namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A project's live pages, each placed by its parent and position, with the
/// signed-in user's favourites and recently opened pages.
/// </summary>
internal sealed record DocTreeResponse(
  IReadOnlyList<DocPageSummaryResponse> Pages,
  IReadOnlyList<Guid> FavouriteIds,
  IReadOnlyList<Guid> RecentIds);
