using Coordina.Api.Core.Persistence;
using Coordina.Api.Modules.Docs.Application;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class PostgresDocSearchStore(CoordinaDbContext dbContext) : IDocSearchStore
{
  private const char MatchStart = '\u0001';

  private const char MatchEnd = '\u0002';

  // Set after each sign of a passage so the words around it are read apart, then taken out.
  private const char WordBreak = '\u0003';

  private static readonly string ApartFromSigns = $"\\&{WordBreak}";

  private static readonly string ExcerptOptions =
    $"StartSel=\"{MatchStart}\", StopSel=\"{MatchEnd}\", MaxFragments=1, MinWords=12, MaxWords=34";

  public async Task<IReadOnlyList<DocTextMatch>> FindAsync(
    IReadOnlyCollection<Guid> pageIds,
    IReadOnlyCollection<string> words,
    int limit,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(words);

    var ids = pageIds.ToArray();
    var typed = words.ToArray();
    var start = MatchStart.ToString();

    // Words such as "the" or "de" count only when nothing else was typed. The
    // passage is the first of these that marks something: the text read in
    // French, then in English, then the headings. For a title it is the start of the text.
    var rows = await dbContext.Database
      .SqlQuery<Row>($"""
        WITH terms AS (
          SELECT
            to_tsquery('doc_exact', word || ':*')
              || plainto_tsquery('doc_french', word)
              || plainto_tsquery('doc_english', word) AS term,
            numnode(plainto_tsquery('doc_french', word)) = 0
              OR numnode(plainto_tsquery('doc_english', word)) = 0 AS is_common
          FROM unnest({typed}) AS word
        ),
        wanted AS (
          SELECT string_agg('(' || term::text || ')', ' & ')::tsquery AS words
          FROM terms
          WHERE NOT is_common OR NOT EXISTS (SELECT 1 FROM terms WHERE NOT is_common)
        ),
        best AS (
          SELECT page.id, page.headings, page.body, page.updated_at, wanted.words, ts_rank(page.search_words, wanted.words, 1) AS rank
          FROM doc_pages page, wanted
          WHERE page.search_words @@ wanted.words AND page.id = ANY ({ids})
          ORDER BY rank DESC, page.updated_at DESC, page.id
          LIMIT {limit}
        )
        SELECT
          best.id AS "PageId",
          COALESCE(
            (SELECT found FROM ts_headline('doc_french', readable.body, best.words, {ExcerptOptions}) AS found WHERE position({start} IN found) > 0),
            (SELECT found FROM ts_headline('doc_english', readable.body, best.words, {ExcerptOptions}) AS found WHERE position({start} IN found) > 0),
            (SELECT found FROM ts_headline('doc_french', readable.headings, best.words, {ExcerptOptions}) AS found WHERE position({start} IN found) > 0),
            (SELECT found FROM ts_headline('doc_english', readable.headings, best.words, {ExcerptOptions}) AS found WHERE position({start} IN found) > 0),
            ts_headline('doc_english', readable.body, best.words, {ExcerptOptions})
          ) AS "Passage"
        FROM best
        CROSS JOIN LATERAL (
          SELECT
            regexp_replace(best.body, {DocSearchSql.Signs}, {ApartFromSigns}, 'g') AS body,
            regexp_replace(best.headings, {DocSearchSql.Signs}, {ApartFromSigns}, 'g') AS headings
        ) readable
        ORDER BY best.rank DESC, best.updated_at DESC, best.id
        """)
      .ToArrayAsync(cancellationToken);

    return [.. rows.Select(row => new DocTextMatch(row.PageId, PartsOf(row.Passage)))];
  }

  private static List<DocExcerptPart> PartsOf(string passage)
  {
    var parts = new List<DocExcerptPart>();

    var text = passage.Replace(WordBreak.ToString(), string.Empty, StringComparison.Ordinal).ReplaceLineEndings(" ");

    foreach (var piece in text.Split(MatchStart))
    {
      var end = piece.IndexOf(MatchEnd, StringComparison.Ordinal);

      if (end > 0)
      {
        parts.Add(new DocExcerptPart(piece[..end], true));
      }

      if (end + 1 < piece.Length)
      {
        parts.Add(new DocExcerptPart(piece[(end + 1)..], false));
      }
    }

    return parts;
  }

  private sealed record Row(Guid PageId, string Passage);
}
