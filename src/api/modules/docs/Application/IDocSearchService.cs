using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Finds a project's pages by what they say.</summary>
internal interface IDocSearchService
{
  Task<Result<IReadOnlyList<DocSearchHitResponse>>> FindAsync(
    Guid workspaceId,
    Guid projectId,
    string? query,
    Guid userId,
    CancellationToken cancellationToken);
}
