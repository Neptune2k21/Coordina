using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Modules.Projects.Application;
using Coordina.Api.Shared.Search;

namespace Coordina.Api.Modules.Docs.Application;

internal sealed class DocFinder(IDocPageStore pages) : IDocFinder
{
  /// <summary>Read before knowing which ones the user may see, so hidden pages rarely crowd out the others.</summary>
  private const int CandidateLimit = 200;

  public async Task<IReadOnlyList<FoundDocPage>> FindByTitleAsync(
    IReadOnlyCollection<ProjectAccess> projects,
    Guid userId,
    NameQuery query,
    CancellationToken cancellationToken)
  {
    var candidates = await pages.FindIdsByTitleAsync(IdsOf(projects), query, CandidateLimit, cancellationToken);

    return await VisibleAsync(projects, userId, candidates, cancellationToken);
  }

  public async Task<IReadOnlyList<FoundDocPage>> ListRecentAsync(
    IReadOnlyCollection<ProjectAccess> projects,
    Guid userId,
    int limit,
    CancellationToken cancellationToken)
  {
    var candidates = await pages.ListRecentIdsAsync(userId, IdsOf(projects), CandidateLimit, cancellationToken);

    return [.. (await VisibleAsync(projects, userId, candidates, cancellationToken)).Take(limit)];
  }

  private async Task<IReadOnlyList<FoundDocPage>> VisibleAsync(
    IReadOnlyCollection<ProjectAccess> projects,
    Guid userId,
    IReadOnlyList<Guid> pageIds,
    CancellationToken cancellationToken)
  {
    if (pageIds.Count == 0)
    {
      return [];
    }

    var tree = await pages.LoadPathsAsync(pageIds, cancellationToken);
    var grants = await pages.ListUserGrantsAsync(IdsOf(projects), userId, cancellationToken);
    var permissions = projects.ToDictionary(
      access => access.Project.Id,
      access => new DocPermissions(tree, grants, userId, access.CanManage(userId)));

    return [.. pageIds
      .Select(tree.Find)
      .OfType<DocPage>()
      .Where(page => permissions[page.ProjectId].CanView(page.Id))
      .Select(page => new FoundDocPage(page, PathTo(tree, page)))];
  }

  private static Guid[] IdsOf(IReadOnlyCollection<ProjectAccess> projects) =>
    [.. projects.Select(access => access.Project.Id)];

  private static string[] PathTo(DocTree tree, DocPage page)
  {
    var above = new Stack<string>();

    for (var parent = page.ParentId; parent is { } id && tree.Find(id) is { } found; parent = found.ParentId)
    {
      above.Push(found.Title);
    }

    return [.. above];
  }
}
