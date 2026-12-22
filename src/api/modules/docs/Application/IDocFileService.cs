using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A file sent to be added to a page.</summary>
internal sealed record DocUpload(string? Name, string? ContentType, long Length, Stream Content);

/// <summary>A file to send back: its bytes, the type to serve them as, and whether it shows inline.</summary>
internal sealed record DocFileDownload(Stream Content, string ContentType, string Name, bool IsInline);

/// <summary>Images and files added to pages, read and written with the page's own permissions.</summary>
internal interface IDocFileService
{
  Task<Result<DocFileResponse>> UploadAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    DocUpload upload,
    Guid userId,
    CancellationToken cancellationToken);

  Task<Result<DocFileDownload>> OpenAsync(
    Guid workspaceId,
    Guid projectId,
    Guid pageId,
    Guid fileId,
    Guid userId,
    CancellationToken cancellationToken);
}
