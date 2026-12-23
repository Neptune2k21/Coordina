using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Projects.Application;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Checks project access, then reads the tree and the user's grants.</summary>
internal sealed class DocContextLoader(IDocPageStore pages, IProjectAccessGuard projectAccess)
{
  public async Task<Result<DocContext>> LoadAsync(
    Guid workspaceId,
    Guid projectId,
    Guid userId,
    bool forWriting,
    CancellationToken cancellationToken)
  {
    var access = forWriting
      ? await projectAccess.AuthorizeWriteAsync(workspaceId, projectId, userId, cancellationToken)
      : await projectAccess.AuthorizeReadAsync(workspaceId, projectId, userId, cancellationToken);

    if (!access.IsSuccess)
    {
      return access.Error;
    }

    var tree = await pages.LoadTreeAsync(projectId, cancellationToken);
    var grants = await pages.ListUserGrantsAsync([projectId], userId, cancellationToken);

    return Result.Success(new DocContext(
      tree,
      new DocPermissions(tree, grants, userId, access.Value.CanManage(userId)),
      access.Value));
  }
}
