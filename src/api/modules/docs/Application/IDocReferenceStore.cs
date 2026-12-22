using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A mention, with the page it is on.</summary>
internal sealed record DocBacklink(Guid PageId, string Excerpt, DocDecision? Decision);

/// <summary>
/// The index of what each page mentions. The page store writes it along with
/// the documents, so it always matches them.
/// </summary>
internal interface IDocReferenceStore
{
  /// <summary>Replaces what a page mentions; writes nothing when it is the same.</summary>
  Task ReplaceAsync(
    Guid pageId,
    IReadOnlyList<DocReference> references,
    CancellationToken cancellationToken);

  /// <summary>Where a target is mentioned on the live pages of a project, in page order.</summary>
  Task<IReadOnlyList<DocBacklink>> ListAsync(
    Guid projectId,
    DocReferenceKind kind,
    Guid targetId,
    CancellationToken cancellationToken);
}
