using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Ordering;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A new place for a page: its parent and its index among the live children.</summary>
internal sealed record DocPlacement(Guid PageId, Guid? ParentId, int Position);

/// <summary>
/// A project's pages, live and trashed, read once so that tree rules (order,
/// depth, cycles, what goes with a trashed page) are computed in one place.
/// </summary>
internal sealed class DocTree
{
  private readonly Dictionary<Guid, DocPage> _pages;
  private readonly ILookup<Guid?, DocPage> _children;

  public DocTree(IEnumerable<DocPage> pages)
  {
    _pages = pages.ToDictionary(page => page.Id);
    _children = _pages.Values
      .OrderBy(page => page.Position)
      .ThenBy(page => page.CreatedAt)
      .ToLookup(page => page.ParentId);
  }

  public IEnumerable<DocPage> Live => _pages.Values.Where(page => !page.IsTrashed);

  public DocPage? Find(Guid pageId) => _pages.GetValueOrDefault(pageId);

  public IReadOnlyList<DocPage> LiveChildren(Guid? parentId) =>
    [.. _children[parentId].Where(page => !page.IsTrashed)];

  /// <summary>Children in any state, trashed ones included.</summary>
  public IEnumerable<DocPage> Children(Guid parentId) => _children[parentId];

  /// <summary>Pages put in the trash themselves, not taken along by a parent, latest first.</summary>
  public IReadOnlyList<DocPage> TrashRoots() =>
    [.. _pages.Values
      .Where(page => page.TrashedWithId == page.Id)
      .OrderByDescending(page => page.TrashedAt)];

  /// <summary>The titles of the pages above a page, the top one first.</summary>
  public IReadOnlyList<string> TitlesAbove(Guid pageId)
  {
    var above = new Stack<string>();

    for (var parent = Find(pageId)?.ParentId; parent is { } id && Find(id) is { } found; parent = found.ParentId)
    {
      above.Push(found.Title);
    }

    return [.. above];
  }

  /// <summary>How deep a page sits, the top level counting as one.</summary>
  public int Depth(Guid? pageId)
  {
    var depth = 0;

    for (var page = pageId is { } id ? Find(id) : null; page is not null; page = page.ParentId is { } parent ? Find(parent) : null)
    {
      depth++;
    }

    return depth;
  }

  /// <summary>Levels in the live subtree of a page, the page itself counting as one.</summary>
  public int Height(Guid pageId) =>
    1 + LiveChildren(pageId).Select(child => Height(child.Id)).DefaultIfEmpty(0).Max();

  /// <summary>Levels in what a page's trashing took with it, the page counting as one.</summary>
  public int TrashedHeight(Guid pageId) => TrashedHeight(pageId, pageId);

  /// <summary>The page and its live descendants, parents before children.</summary>
  public IReadOnlyList<DocPage> LiveSubtree(Guid pageId)
  {
    var subtree = new List<DocPage>();
    Collect(pageId, page => !page.IsTrashed, subtree);
    return subtree;
  }

  /// <summary>The page and the descendants its own trashing took with it.</summary>
  public IReadOnlyList<DocPage> TrashedWith(Guid pageId)
  {
    var subtree = new List<DocPage>();
    Collect(pageId, page => page.TrashedWithId == pageId, subtree);
    return subtree;
  }

  public bool IsWithin(Guid pageId, Guid ancestorId)
  {
    for (var page = Find(pageId); page is not null; page = page.ParentId is { } parent ? Find(parent) : null)
    {
      if (page.Id == ancestorId)
      {
        return true;
      }
    }

    return false;
  }

  /// <summary>
  /// The placements that put a page at <paramref name="position"/> among the
  /// live children of <paramref name="parentId"/> and close the gap it leaves.
  /// A position past the end means last.
  /// </summary>
  public IReadOnlyList<DocPlacement> Place(Guid pageId, Guid? parentId, int? position)
  {
    var page = Find(pageId);
    var placements = new List<DocPlacement>();

    if (page is not null && !page.IsTrashed && page.ParentId != parentId)
    {
      placements.AddRange(Renumber(page.ParentId, LiveChildren(page.ParentId).Where(sibling => sibling.Id != pageId)));
    }

    var siblings = OrderedPositions.MoveTo(
      LiveChildren(parentId),
      page ?? throw new InvalidOperationException("Only known pages can be placed."),
      position);
    placements.AddRange(Renumber(parentId, siblings));

    return placements;
  }

  /// <summary>
  /// Where <paramref name="count"/> new pages go among the live children of
  /// <paramref name="parentId"/>, and the siblings shifted to make room.
  /// </summary>
  public (int Position, IReadOnlyList<DocPlacement> Shifts) MakeRoom(Guid? parentId, int? position, int count = 1)
  {
    var siblings = LiveChildren(parentId);
    var index = OrderedPositions.Slot(position, siblings.Count);

    return (index, [.. siblings
      .Skip(index)
      .Select((sibling, offset) => new DocPlacement(sibling.Id, parentId, index + count + offset))]);
  }

  /// <summary>The placements that close the gap a page leaves among its siblings.</summary>
  public IReadOnlyList<DocPlacement> Remove(Guid pageId)
  {
    var page = Find(pageId);

    return page is null
      ? []
      : Renumber(page.ParentId, LiveChildren(page.ParentId).Where(sibling => sibling.Id != pageId));
  }

  private int TrashedHeight(Guid pageId, Guid rootId) =>
    1 + Children(pageId)
      .Where(child => child.TrashedWithId == rootId)
      .Select(child => TrashedHeight(child.Id, rootId))
      .DefaultIfEmpty(0)
      .Max();

  private static IReadOnlyList<DocPlacement> Renumber(Guid? parentId, IEnumerable<DocPage> siblings) =>
    [.. OrderedPositions
      .Renumber(siblings, (sibling, index) => sibling.Position == index && sibling.ParentId == parentId)
      .Select(entry => new DocPlacement(entry.Item.Id, parentId, entry.Position))];

  private void Collect(Guid pageId, Func<DocPage, bool> include, List<DocPage> into)
  {
    if (Find(pageId) is not { } page || !include(page))
    {
      return;
    }

    into.Add(page);

    foreach (var child in _children[pageId])
    {
      Collect(child.Id, include, into);
    }
  }
}
