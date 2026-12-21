using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// The files duplicated pages take with them. Each copy is a file of the new
/// page, read with that page's permissions, over the same stored bytes.
/// </summary>
internal sealed class DocFileCopies
{
  private readonly Dictionary<Guid, DocFile> _bySource;

  private DocFileCopies(Dictionary<Guid, DocFile> bySource) => _bySource = bySource;

  public IReadOnlyCollection<DocFile> Files => _bySource.Values;

  /// <summary>
  /// Copies the files the pages still show; one taken out of a page stays
  /// behind, so the copy never brings back what was removed.
  /// </summary>
  public static DocFileCopies For(
    IEnumerable<DocFile> files,
    IReadOnlyDictionary<Guid, Guid> pageCopies,
    IReadOnlyDictionary<Guid, string> contents,
    IEnumerable<DocPage> pages)
  {
    var covers = pages.ToDictionary(page => page.Id, page => page.Cover);

    return new DocFileCopies(files
      .Where(file => IsShown(file.Id, contents.GetValueOrDefault(file.PageId), covers[file.PageId]))
      .ToDictionary(file => file.Id, file => file with { Id = Guid.NewGuid(), PageId = pageCopies[file.PageId] }));
  }

  /// <summary>A document or a cover with each copied file's id in place of the original's.</summary>
  public string? Rewrite(string? value) =>
    value is null
      ? null
      : _bySource.Aggregate(value, (text, copy) =>
        text.Replace(copy.Key.ToString(), copy.Value.Id.ToString(), StringComparison.OrdinalIgnoreCase));

  /// <summary>Whether a page shows a file, in its document or as its cover.</summary>
  public static bool IsShown(Guid fileId, string? content, string? cover) =>
    Mentions(content, fileId) || Mentions(cover, fileId);

  private static bool Mentions(string? value, Guid fileId) =>
    value?.Contains(fileId.ToString(), StringComparison.OrdinalIgnoreCase) == true;
}
