using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Contracts;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Which pages mention a card, a page or a person.</summary>
internal interface IDocBacklinkService
{
  Task<Result<IReadOnlyList<DocBacklinkResponse>>> ListAsync(
    Guid workspaceId,
    Guid projectId,
    string? kind,
    Guid? targetId,
    Guid userId,
    CancellationToken cancellationToken);
}
