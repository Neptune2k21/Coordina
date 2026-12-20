using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// <c>Kind</c> is <c>PAGE</c> (default) or <c>FOLDER</c>. Without a parent the
/// page goes to the top level; without a position, after its siblings. A
/// <c>Template</c> fills a new page's document, and its title and icon when
/// they are not given. <c>Access</c> defaults to <c>PROJECT_EDIT</c>;
/// <c>INVITED_ONLY</c> makes a page only its author and the owners see. <c>Icon</c> is an icon id such as <c>ph:rocket-launch</c>.
/// </summary>
internal sealed record CreateDocPageRequest(
  [property: EnumCodes<DocPageKind>] string? Kind = null,
  Guid? ParentId = null,
  string? Title = null,
  string? Icon = null,
  [property: EnumCodes<DocTemplate>] string? Template = null,
  [property: EnumCodes<DocPageAccess>] string? Access = null,
  int? Position = null);
