using System.Text.Json;

namespace Coordina.Api.Integration.Tests.Support;

public sealed record DocPageSummaryResponse(
  string Id,
  string? ParentId,
  string Kind,
  string Title,
  string? Icon,
  string Width,
  string Access,
  string Permission,
  int Position,
  string CreatedById,
  DateTimeOffset CreatedAt,
  string UpdatedById,
  DateTimeOffset UpdatedAt,
  DateTimeOffset? TrashedAt);

public sealed record DocTreeResponse(
  DocPageSummaryResponse[] Pages,
  string[] FavouriteIds,
  string[] RecentIds);

public sealed record DocPageResponse(
  DocPageSummaryResponse Page,
  int Revision,
  int SchemaVersion,
  JsonElement? Content);

public sealed record DocContentSavedResponse(
  int Revision,
  string UpdatedById,
  DateTimeOffset UpdatedAt);

public sealed record DocTemplateResponse(
  string Template,
  string Name,
  string Description,
  string Icon);

public sealed record DocSharingResponse(string Access, DocGrantResponse[] People);

public sealed record DocGrantResponse(string UserId, string Permission);
