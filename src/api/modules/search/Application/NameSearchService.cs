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
/// when nothing matches as typed, so they never bury what was asked for. A
/// card's identifier finds that card, and a project's key the project.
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

    var identified = await FindIdentifiedAsync(workspaceId, visible, query, cancellationToken);
    var found = await FindAsync(workspaceId, visible, wanted, userId, cancellationToken);

    if (identified is null && found.Count == 0 && wanted.Words.Any(NameQuery.CanHaveTypos))
    {
      found = await FindAsync(workspaceId, visible, wanted.WithTypos(), userId, cancellationToken);
    }

    return Result.Success<IReadOnlyList<NameHitResponse>>(
      [.. found
        .OrderBy(entry => entry.Rank)
        .ThenByDescending(entry => entry.Hit.Project.Id == currentProjectId)
        .ThenBy(entry => entry.Hit.Card?.IsCompleted ?? false)
        .Select(entry => entry.Hit)
        .Where(hit => hit.Id != identified?.Id)
        .Prepend(identified)
        .OfType<NameHitResponse>()
        .GroupBy(hit => hit.Kind)
        .SelectMany(kind => kind.Take(LimitPerKind))]);
  }

  private async Task<NameHitResponse?> FindIdentifiedAsync(
    Guid workspaceId,
    ProjectAccess[] visible,
    string? query,
    CancellationToken cancellationToken)
  {
    if (CardIdentifier.Parse(query) is not { } identifier
      || visible.FirstOrDefault(access => access.Project.Key == identifier.ProjectKey) is not { } access)
    {
      return null;
    }

    var card = await boards.FindCardByNumberAsync(
      workspaceId,
      access.Project.Id,
      identifier.Number,
      cancellationToken);

    return card is null ? null : ToHit(card, ProjectsById(visible));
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
      .Select(hit => (Rank: RankOf(hit, query), Hit: hit))
      .Where(entry => entry.Rank is not null)
      .Select(entry => (entry.Rank!.Value, entry.Hit))];
  }

  private static NameRank? RankOf(NameHitResponse hit, NameQuery query) =>
    hit.Kind == EnumCode.Format(NameHitKind.Project) && query.RankOf(hit.Project.Key) == NameRank.Exact
      ? NameRank.Exact
      : query.RankOf(hit.Name);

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
        card.Identifier.ToString(),
        card.ListTitle,
        EnumCode.Format(card.TaskStatus),
        card.IsCompleted,
        card.MilestoneDate));

  private static NameHitProjectResponse ToProject(Project project) =>
    new(project.Id, project.Key, project.Name, project.Icon, project.Color);
}
