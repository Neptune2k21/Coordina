using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Changes to the shape of the tree: moving, duplicating, the trash.</summary>
internal interface IDocTreeService
{
  Task<Result<DocPageSummaryResponse>> MoveAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    MoveDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocPageSummaryResponse>> DuplicateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result> TrashAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<IReadOnlyList<DocPageSummaryResponse>>> ListTrashAsync(
    Guid workspaceId,
    Guid projectId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocPageSummaryResponse>> RestoreAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result> DeleteAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);
}
