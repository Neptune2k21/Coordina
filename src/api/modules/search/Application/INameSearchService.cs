using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Search.Contracts;

namespace Coordina.Api.Modules.Search.Application;

/// <summary>Finds projects, milestones, pages and cards of a workspace by their name.</summary>
internal interface INameSearchService
{
  Task<Result<IReadOnlyList<NameHitResponse>>> FindAsync(
    Guid workspaceId,
    string? query,
    Guid? currentProjectId,
    Guid userId,
    CancellationToken cancellationToken);
}
