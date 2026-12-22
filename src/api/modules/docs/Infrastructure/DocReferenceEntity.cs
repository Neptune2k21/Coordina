using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocReferenceEntity
{
  public Guid PageId { get; set; }
  /// <summary>The mention's place among those of its page.</summary>
  public int Position { get; set; }
  public DocReferenceKind Kind { get; set; }
  public Guid TargetId { get; set; }
  public required string Excerpt { get; set; }
  public bool IsDecision { get; set; }
  public DateOnly? DecidedOn { get; set; }
  public Guid? DecidedById { get; set; }

  public DocPageEntity? Page { get; set; }
}
