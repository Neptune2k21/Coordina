using System.Globalization;
using System.Text;

namespace Coordina.Api.Shared.Search;

/// <summary>
/// What someone types to find a thing by its name. Capitals and accents do not
/// matter, and words may come in any order. The database proposes the names
/// that may match (<see cref="NameSearchExtensions"/>); <see cref="RankOf"/>
/// decides, so every kind of thing is matched and ranked the same way.
/// </summary>
internal sealed record NameQuery
{
  public const int MaxLength = 100;

  public const int MaxWords = 8;

  /// <summary>A shorter word is a letter away from too many others to guess what was meant.</summary>
  public const int MinTypoLength = 5;

  private const int TwoTyposLength = 9;

  private NameQuery(IReadOnlyList<string> words)
  {
    Words = words;
    Text = string.Join(' ', words);
  }

  /// <summary>The words typed, without capitals or accents.</summary>
  public IReadOnlyList<string> Words { get; }

  public string Text { get; }

  /// <summary>Whether a name a slip away from what was typed matches too.</summary>
  public bool AllowsTypos { get; private init; }

  /// <summary>The query, or null when nothing was typed.</summary>
  public static NameQuery? Parse(string? text)
  {
    var words = Fold(text ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries);

    return words.Length == 0 ? null : new NameQuery([.. words.Take(MaxWords)]);
  }

  public static bool CanHaveTypos(string word)
  {
    ArgumentNullException.ThrowIfNull(word);

    return word.Length >= MinTypoLength;
  }

  public NameQuery WithTypos() => this with { AllowsTypos = true };

  /// <summary>How closely a name matches, or null when it does not.</summary>
  public NameRank? RankOf(string name)
  {
    var folded = string.Join(' ', Fold(name).Split(' ', StringSplitOptions.RemoveEmptyEntries));

    if (folded.StartsWith(Text, StringComparison.Ordinal))
    {
      return folded.Length == Text.Length ? NameRank.Exact : NameRank.Start;
    }

    if (Words.All(word => StartsAWord(folded, word)))
    {
      return NameRank.WordStarts;
    }

    if (Words.All(word => folded.Contains(word, StringComparison.Ordinal)))
    {
      return NameRank.Contained;
    }

    return AllowsTypos && Words.All(word => folded.Contains(word, StringComparison.Ordinal) || IsSlipOf(folded, word))
      ? NameRank.Typo
      : null;
  }

  private static bool StartsAWord(string name, string word)
  {
    for (var at = name.IndexOf(word, StringComparison.Ordinal); at >= 0; at = name.IndexOf(word, at + 1, StringComparison.Ordinal))
    {
      if (at == 0 || !char.IsLetterOrDigit(name[at - 1]))
      {
        return true;
      }
    }

    return false;
  }

  private static bool IsSlipOf(string name, string word) =>
    CanHaveTypos(word)
      && WordsIn(name).Any(candidate => SlipsToStartOf(candidate, word) <= (word.Length < TwoTyposLength ? 1 : 2));

  // "l'écran" holds the word "écran": a name's words end at anything but a letter or a digit.
  private static string[] WordsIn(string name) =>
    string.Concat(name.Select(letter => char.IsLetterOrDigit(letter) ? letter : ' '))
      .Split(' ', StringSplitOptions.RemoveEmptyEntries);

  // The fewest letters to add, drop, change or swap with their neighbour to
  // turn the word into the start of the candidate, which may still be typed.
  private static int SlipsToStartOf(string candidate, string word)
  {
    var beforeLast = new int[candidate.Length + 1];
    var last = Enumerable.Range(0, candidate.Length + 1).ToArray();

    for (var typed = 1; typed <= word.Length; typed++)
    {
      var current = new int[candidate.Length + 1];
      current[0] = typed;

      for (var read = 1; read <= candidate.Length; read++)
      {
        var isSame = word[typed - 1] == candidate[read - 1];
        current[read] = Math.Min(
          Math.Min(last[read], current[read - 1]) + 1,
          last[read - 1] + (isSame ? 0 : 1));

        if (typed > 1 && read > 1 && word[typed - 1] == candidate[read - 2] && word[typed - 2] == candidate[read - 1])
        {
          current[read] = Math.Min(current[read], beforeLast[read - 2] + 1);
        }
      }

      (beforeLast, last) = (last, current);
    }

    return last.Min();
  }

  // Spaces and control characters become single separators; PostgreSQL's
  // unaccent spells the joined letters out the same way.
  private static string Fold(string text)
  {
    var folded = new StringBuilder(text.Length);

    foreach (var letter in text.Normalize(NormalizationForm.FormD))
    {
      if (char.IsWhiteSpace(letter) || char.IsControl(letter))
      {
        folded.Append(' ');
        continue;
      }

      if (CharUnicodeInfo.GetUnicodeCategory(letter) == UnicodeCategory.NonSpacingMark)
      {
        continue;
      }

      var lower = char.ToLowerInvariant(letter);
      _ = lower switch
      {
        'œ' => folded.Append("oe"),
        'æ' => folded.Append("ae"),
        'ß' => folded.Append("ss"),
        'ø' => folded.Append('o'),
        'ł' => folded.Append('l'),
        _ => folded.Append(lower)
      };
    }

    return folded.ToString();
  }
}
