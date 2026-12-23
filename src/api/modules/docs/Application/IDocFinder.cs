using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Modules.Projects.Application;
using Coordina.Api.Shared.Search;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A page the user may open, with the titles of the pages above it, the top one first.</summary>
internal sealed record FoundDocPage(DocPage Page, IReadOnlyList<string> Path);

/// <summary>
/// Finds pages across projects the user has access to. Pages they may not see
/// are left out, as they are everywhere else.
/// </summary>
internal interface IDocFinder
{
  Task<IReadOnlyList<FoundDocPage>> FindByTitleAsync(
    IReadOnlyCollection<ProjectAccess> projects,
    Guid userId,
    NameQuery query,
    CancellationToken cancellationToken);

  /// <summary>The pages the user opened last, the latest first.</summary>
  Task<IReadOnlyList<FoundDocPage>> ListRecentAsync(
    IReadOnlyCollection<ProjectAccess> projects,
    Guid userId,
    int limit,
    CancellationToken cancellationToken);
}
