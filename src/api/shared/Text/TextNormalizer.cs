using System.Globalization;
using System.Text;

namespace Coordina.Api.Shared.Text;

internal static class TextNormalizer
{
  /// <summary>Trims the value and maps blank input to <c>null</c>.</summary>
  public static string? TrimToNull(string? value)
  {
    var trimmed = value?.Trim();
    return string.IsNullOrEmpty(trimmed) ? null : trimmed;
  }

  /// <summary>
  /// Trims every value, drops blanks and case-insensitive duplicates, and keeps
  /// at most <paramref name="limit"/> entries in their original order.
  /// </summary>
  public static string[] DistinctNonBlank(IEnumerable<string?>? values, int limit)
  {
    ArgumentOutOfRangeException.ThrowIfNegative(limit);

    return (values ?? [])
      .Select(TrimToNull)
      .OfType<string>()
      .Distinct(StringComparer.OrdinalIgnoreCase)
      .Take(limit)
      .ToArray();
  }

  /// <summary>
  /// The text without capitals or accents, joined letters spelled out as
  /// PostgreSQL's unaccent does. Spaces and control characters become spaces.
  /// </summary>
  public static string Fold(string text)
  {
    ArgumentNullException.ThrowIfNull(text);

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
