using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace Coordina.Api.Shared.Search;

/// <summary>
/// Finds rows by name in PostgreSQL, with its <c>unaccent</c> and
/// <c>pg_trgm</c> extensions. What comes back may match: keep the rows
/// <see cref="NameQuery.RankOf"/> gives a rank to.
/// </summary>
internal static class NameSearchExtensions
{
  private const string Escape = "\\";

  /// <summary>
  /// Low on purpose. Two swapped letters leave few trigrams in common
  /// ("ercan" and "ecran" score 0.2), and the rank drops the false friends.
  /// </summary>
  private const double MinSimilarity = 0.1;

  /// <summary>Keeps the rows whose name may match, the closest first.</summary>
  public static IOrderedQueryable<TRow> WhereNameMatches<TRow>(
    this IQueryable<TRow> rows,
    Expression<Func<TRow, string>> name,
    NameQuery query)
  {
    ArgumentNullException.ThrowIfNull(rows);
    ArgumentNullException.ThrowIfNull(name);
    ArgumentNullException.ThrowIfNull(query);

    foreach (var word in query.Words)
    {
      rows = rows.Where(On(name, MayHold(word, query.AllowsTypos && NameQuery.CanHaveTypos(word))));
    }

    var start = $"{EscapeLike(query.Text)}%";
    var text = query.Text;

    return rows
      .OrderByDescending(On(name, value => EF.Functions.ILike(EF.Functions.Unaccent(value), start, Escape)))
      .ThenByDescending(On(name, value => EF.Functions.TrigramsWordSimilarity(text, EF.Functions.Unaccent(value))));
  }

  private static Expression<Func<string, bool>> MayHold(string word, bool allowsTypos)
  {
    var pattern = $"%{EscapeLike(word)}%";

    return allowsTypos
      ? value => EF.Functions.ILike(EF.Functions.Unaccent(value), pattern, Escape)
        || EF.Functions.TrigramsWordSimilarity(word, EF.Functions.Unaccent(value)) >= MinSimilarity
      : value => EF.Functions.ILike(EF.Functions.Unaccent(value), pattern, Escape);
  }

  /// <summary>The same expression, about a row's name instead of a name.</summary>
  private static Expression<Func<TRow, TValue>> On<TRow, TValue>(
    Expression<Func<TRow, string>> name,
    Expression<Func<string, TValue>> about) =>
    Expression.Lambda<Func<TRow, TValue>>(
      ReplacingExpressionVisitor.Replace(about.Parameters[0], name.Body, about.Body),
      name.Parameters);

  private static string EscapeLike(string text) =>
    text
      .Replace(Escape, Escape + Escape, StringComparison.Ordinal)
      .Replace("%", Escape + "%", StringComparison.Ordinal)
      .Replace("_", Escape + "_", StringComparison.Ordinal);
}
