using System.Text.Json;
using Coordina.Api.Modules.Docs.Contracts;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;

namespace Coordina.Api.Modules.Docs.Application;

internal static class DocResponseMapper
{
  public static DocPageSummaryResponse ToSummary(DocPage page, DocPermission permission) =>
    new(
      page.Id,
      page.ParentId,
      EnumCode.Format(page.Kind),
      page.Title,
      page.Icon,
      page.Cover,
      EnumCode.Format(page.Width),
      EnumCode.Format(page.Access),
      EnumCode.Format(permission),
      page.Position,
      page.CreatedById,
      page.CreatedAt,
      page.UpdatedById,
      page.UpdatedAt,
      page.TrashedAt);

  public static DocPageResponse ToResponse(DocPage page, DocPermission permission, string? content) =>
    new(
      ToSummary(page, permission),
      page.Revision,
      DocContentRules.SchemaVersion,
      content is null ? null : JsonElement.Parse(content));

  /// <summary>A page as the context's user sees it; only call it for pages they can see.</summary>
  public static DocPageSummaryResponse ToSummary(DocContext context, DocPage page) =>
    ToSummary(page, context.Permissions.Of(page.Id) ?? throw new InvalidOperationException("The user cannot see this page."));

  public static DocTemplateResponse ToResponse(DocTemplateDefinition template) =>
    new(EnumCode.Format(template.Template), template.Name, template.Description, template.Icon);
}
