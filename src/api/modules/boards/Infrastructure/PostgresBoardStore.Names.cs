using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.Search;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Boards.Infrastructure;

// Finding cards by name across boards.
internal sealed partial class PostgresBoardStore
{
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
      .Select(card => new NamedCard(
        card.Id,
        card.ProjectId,
        card.Title,
        card.List!.Title,
        card.List.TaskStatus,
        card.IsCompleted,
        card.MilestoneDate))
      .ToArrayAsync(cancellationToken);
}
