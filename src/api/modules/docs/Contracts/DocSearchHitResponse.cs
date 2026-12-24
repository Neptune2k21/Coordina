namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A page found by its text: the titles of the pages above it, the top one
/// first, and the passage that matches, in pieces so the words found can stand out.
/// </summary>
internal sealed record DocSearchHitResponse(
  DocPageSummaryResponse Page,
  IReadOnlyList<string> Path,
  IReadOnlyList<DocExcerptPartResponse> Excerpt);

internal sealed record DocExcerptPartResponse(string Text, bool IsMatch);
