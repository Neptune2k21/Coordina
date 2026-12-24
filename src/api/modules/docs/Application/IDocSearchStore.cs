namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A page whose text matches, and the passage that does.</summary>
internal sealed record DocTextMatch(Guid PageId, IReadOnlyList<DocExcerptPart> Excerpt);

/// <summary>A piece of a passage, and whether it is one of the words searched.</summary>
internal sealed record DocExcerptPart(string Text, bool IsMatch);

internal interface IDocSearchStore
{
  /// <summary>
  /// The pages, among these, whose title or text holds every word, the best
  /// match first. A word also finds its other forms in French and English,
  /// and the longer words it starts.
  /// </summary>
  Task<IReadOnlyList<DocTextMatch>> FindAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<string> words,
    int limit,
    CancellationToken cancellationToken);
}
