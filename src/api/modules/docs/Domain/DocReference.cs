namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>
/// One thing a page mentions, with the text around it, and the decision it is
/// mentioned in, if any. <paramref name="Excerpt"/> is empty for a block that
/// shows the target without a sentence, such as a card list.
/// </summary>
internal sealed record DocReference(
  DocReferenceKind Kind,
  Guid TargetId,
  string Excerpt,
  DocDecision? Decision);

/// <summary>When a decision was taken and by whom, as far as the page says.</summary>
internal sealed record DocDecision(DateOnly? DecidedOn, Guid? DecidedById);
