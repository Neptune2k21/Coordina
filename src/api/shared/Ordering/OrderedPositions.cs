namespace Coordina.Api.Shared.Ordering;

/// <summary>
/// Positions of items kept in a user-chosen order (lists of a board, pages
/// under a parent): positions run from 0 without gaps, an index past the end
/// means last, and moving an item shifts the ones after it.
/// </summary>
internal static class OrderedPositions
{
  /// <summary>Where an item asked for at <paramref name="index"/> goes among <paramref name="count"/> others: clamped, last when null.</summary>
  public static int Slot(int? index, int count) => Math.Clamp(index ?? count, 0, count);

  /// <summary>The order with <paramref name="item"/> taken out of it, if there, and put back at <paramref name="index"/>.</summary>
  public static List<T> MoveTo<T>(IEnumerable<T> ordered, T item, int? index)
  {
    var items = ordered.Where(candidate => !EqualityComparer<T>.Default.Equals(candidate, item)).ToList();
    items.Insert(Slot(index, items.Count), item);
    return items;
  }

  /// <summary>
  /// The items whose position is not yet their index in <paramref name="ordered"/>,
  /// with that index. <paramref name="isAt"/> says whether an item already
  /// sits at an index, so callers can count other changes, such as a new parent.
  /// </summary>
  public static IReadOnlyList<(T Item, int Position)> Renumber<T>(IEnumerable<T> ordered, Func<T, int, bool> isAt)
  {
    ArgumentNullException.ThrowIfNull(isAt);

    return [.. ordered
      .Select((item, position) => (Item: item, Position: position))
      .Where(entry => !isAt(entry.Item, entry.Position))];
  }
}
