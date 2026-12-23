using System.Linq.Expressions;
using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.Search;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Boards.Infrastructure;

// Finding cards by name or number across boards.
internal sealed partial class PostgresBoardStore
{
  private static readonly Expression<Func<BoardCardEntity, NamedCard>> AsNamedCard = card => new NamedCard(
    card.Id,
    card.ProjectId,
    new CardIdentifier(card.Board!.Project!.Key, card.Number),
    card.Title,
    card.List!.Title,
    card.List.TaskStatus,
    card.IsCompleted,
    card.MilestoneDate);

  public async Task<IReadOnlyList<NamedCard>> FindCardsByNameAsync(
    Guid workspaceId,
    IReadOnlyCollection<Guid> projectIds,
    NameQuery query,
    int limit,
    CancellationToken cancellationToken) =>
    await BoardCards
      .AsNoTracking()
      .Where(card => card.WorkspaceId == workspaceId && projectIds.Contains(card.ProjectId))
      .WhereNameMatches(card => card.Title, query)
      .ThenByDescending(card => card.UpdatedAt)
      .ThenBy(card => card.Id)
      .Take(limit)
      .Select(AsNamedCard)
      .ToArrayAsync(cancellationToken);

  public Task<NamedCard?> FindCardByNumberAsync(
    Guid workspaceId,
    Guid projectId,
    int number,
    CancellationToken cancellationToken) =>
    BoardCards
      .AsNoTracking()
      .Where(card => card.WorkspaceId == workspaceId
        && card.ProjectId == projectId
        && card.Number == number)
      .Select(AsNamedCard)
      .SingleOrDefaultAsync(cancellationToken);
}
