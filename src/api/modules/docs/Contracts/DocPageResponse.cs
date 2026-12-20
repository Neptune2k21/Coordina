using System.Text.Json;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A page with its document. <c>Content</c> is the editor's JSON in
/// <c>SchemaVersion</c>; folders have none. Send <c>Revision</c> back when
/// saving, so a save made from an older copy is refused.
/// </summary>
internal sealed record DocPageResponse(
  DocPageSummaryResponse Page,
  int Revision,
  int SchemaVersion,
  JsonElement? Content);
