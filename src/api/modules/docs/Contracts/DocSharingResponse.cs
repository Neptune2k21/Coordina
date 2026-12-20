using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>Who may use a page besides its author and the owners.</summary>
internal sealed record DocSharingResponse(
  [property: EnumCodes<DocPageAccess>] string Access,
  IReadOnlyList<DocGrantResponse> People);

internal sealed record DocGrantResponse(
  Guid UserId,
  [property: EnumCodes<DocPermission>] string Permission);
