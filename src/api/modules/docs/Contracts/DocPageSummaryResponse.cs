using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A page or folder as the tree shows it, without its document. <c>Access</c>
/// is what the whole project may do with it; <c>Permission</c> is what the
/// signed-in user may do.
/// </summary>
internal sealed record DocPageSummaryResponse(
  Guid Id,
  Guid? ParentId,
  [property: EnumCodes<DocPageKind>] string Kind,
  string Title,
  string? Icon,
  string? Cover,
  [property: EnumCodes<DocPageWidth>] string Width,
  [property: EnumCodes<DocPageAccess>] string Access,
  [property: EnumCodes<DocPermission>] string Permission,
  int Position,
  Guid CreatedById,
  DateTimeOffset CreatedAt,
  Guid UpdatedById,
  DateTimeOffset UpdatedAt,
  DateTimeOffset? TrashedAt);
