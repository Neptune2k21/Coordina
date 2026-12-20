using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// The general access and the whole list of invited people, each with
/// <c>VIEW</c> or <c>EDIT</c>. People left out lose their invitation.
/// </summary>
internal sealed record UpdateDocSharingRequest(
  [property: EnumCodes<DocPageAccess>] string? Access = null,
  IReadOnlyList<DocGrantRequest>? People = null);

internal sealed record DocGrantRequest(
  Guid? UserId = null,
  [property: EnumCodes<DocPermission>] string? Permission = null);
