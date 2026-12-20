using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Reading, creating and editing pages, and each user's favourites and recent pages.</summary>
internal interface IDocPageService
{
  IReadOnlyList<DocTemplateResponse> ListTemplates();

  Task<Result<DocTreeResponse>> GetTreeAsync(
    Guid workspaceId,
    Guid projectId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocPageResponse>> GetAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocPageResponse>> CreateAsync(
    Guid workspaceId,
    Guid projectId,
    CreateDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocPageSummaryResponse>> UpdateAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    UpdateDocPageRequest request,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocContentSavedResponse>> SaveContentAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    SaveDocContentRequest request,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result> RecordVisitAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result> SetFavouriteAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    bool isFavourite,
    Guid userId,
    CancellationToken cancellationToken);
}
