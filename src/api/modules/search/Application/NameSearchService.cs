using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Boards.Application;
using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Projects.Application;
using Coordina.Api.Modules.Projects.Domain;
using Coordina.Api.Modules.Search.Contracts;
using Coordina.Api.Modules.Search.Domain;
using Coordina.Api.Modules.Workspaces.Application;
using Coordina.Api.Shared.Enums;
using Coordina.Api.Shared.Search;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Search.Application;

/// <summary>
/// Asks each module for the names that match, then ranks them together: the
/// closest name first, whatever it is the name of. Typos are considered only
/// when nothing matches as typed, so they never bury what was asked for.
/// </summary>
internal sealed class NameSearchService(
  IWorkspaceStore workspaces,
  IProjectStore projects,
  IBoardStore boards,
  IDocFinder docs) : INameSearchService
{
  public const int LimitPerKind = 6;

  public const int RecentLimit = 6;

  private const int CardCandidateLimit = 200;

  public async Task<Result<IReadOnlyList<NameHitResponse>>> FindAsync(
    Guid workspaceId,
    string? query,
    Guid? currentProjectId,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var errors = new ValidationErrors().MaxLength("Query", query, "Query", NameQuery.MaxLength);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    if (await workspaces.FindUserRoleAsync(workspaceId, userId, cancellationToken) is not { } role)
    {
      return Error.NotFound();
    }

    var visible = (await projects.ListForWorkspaceAsync(
        workspaceId,
        includeArchived: false,
        includeCompleted: true,
        cancellationToken))
      .Select(project => new ProjectAccess(role, project))
      .ToArray();

    if (NameQuery.Parse(query) is not { } wanted)
    {
      var recent = await docs.ListRecentAsync(visible, userId, RecentLimit, cancellationToken);
      return Result.Success<IReadOnlyList<NameHitResponse>>([.. recent.Select(page => ToHit(page, ProjectsById(visible)))]);
    }

    var found = await FindAsync(workspaceId, visible, wanted, userId, cancellationToken);

    if (found.Count == 0 && wanted.Words.Any(NameQuery.CanHaveTypos))
    {
      found = await FindAsync(workspaceId, visible, wanted.WithTypos(), userId, cancellationToken);
    }

    return Result.Success<IReadOnlyList<NameHitResponse>>(
      [.. found
        .OrderBy(entry => entry.Rank)
        .ThenByDescending(entry => entry.Hit.Project.Id == currentProjectId)
        .ThenBy(entry => entry.Hit.Card?.IsCompleted ?? false)
        .Select(entry => entry.Hit)
        .GroupBy(hit => hit.Kind)
        .SelectMany(kind => kind.Take(LimitPerKind))]);
  }

  private async Task<IReadOnlyList<(NameRank Rank, NameHitResponse Hit)>> FindAsync(
    Guid workspaceId,
    ProjectAccess[] visible,
    NameQuery query,
    Guid userId,
    CancellationToken cancellationToken)
  {
    var byId = ProjectsById(visible);
    var pages = await docs.FindByTitleAsync(visible, userId, query, cancellationToken);
    var cards = await boards.FindCardsByNameAsync(workspaceId, byId.Keys, query, CardCandidateLimit, cancellationToken);

    return [.. visible
      .Select(access => ToHit(access.Project))
      .Concat(cards.Where(card => card.MilestoneDate is not null).Select(card => ToHit(card, byId)))
      .Concat(pages.Select(page => ToHit(page, byId)))
      .Concat(cards.Where(card => card.MilestoneDate is null).Select(card => ToHit(card, byId)))
      .Select(hit => (Rank: query.RankOf(hit.Name), Hit: hit))
      .Where(entry => entry.Rank is not null)
      .Select(entry => (entry.Rank!.Value, entry.Hit))];
  }

  private static Dictionary<Guid, Project> ProjectsById(ProjectAccess[] visible) =>
    visible.ToDictionary(access => access.Project.Id, access => access.Project);

  private static NameHitResponse ToHit(Project project) =>
    new(EnumCode.Format(NameHitKind.Project), project.Id, project.Name, ToProject(project), null, [], null);

  private static NameHitResponse ToHit(FoundDocPage found, Dictionary<Guid, Project> projects) =>
    new(
      EnumCode.Format(NameHitKind.Page),
      found.Page.Id,
      found.Page.Title,
      ToProject(projects[found.Page.ProjectId]),
      found.Page.Icon,
      found.Path,
      null);

  private static NameHitResponse ToHit(NamedCard card, Dictionary<Guid, Project> projects) =>
    new(
      EnumCode.Format(card.MilestoneDate is null ? NameHitKind.Card : NameHitKind.Milestone),
      card.Id,
      card.Title,
      ToProject(projects[card.ProjectId]),
      null,
      [],
      new NameHitCardResponse(
        card.ListTitle,
        EnumCode.Format(card.TaskStatus),
        card.IsCompleted,
        card.MilestoneDate));

  private static NameHitProjectResponse ToProject(Project project) =>
    new(project.Id, project.Name, project.Icon, project.Color);
}
