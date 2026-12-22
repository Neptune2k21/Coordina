namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A page that mentions something: the sentences around the mentions, and the
/// decisions of that page it is mentioned in.
/// </summary>
internal sealed record DocBacklinkResponse(
  DocPageSummaryResponse Page,
  IReadOnlyList<string> Excerpts,
  IReadOnlyList<DocDecisionResponse> Decisions);

internal sealed record DocDecisionResponse(
  string Text,
  DateOnly? DecidedOn,
  Guid? DecidedById);
