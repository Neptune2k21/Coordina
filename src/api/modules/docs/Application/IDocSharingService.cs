using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Who may use a page: its general access and the people invited to it.</summary>
internal interface IDocSharingService
{
  Task<Result<DocSharingResponse>> GetAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocSharingResponse>> UpdateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    UpdateDocSharingRequest request,
    Guid userId,
    CancellationToken cancellationToken);
}
