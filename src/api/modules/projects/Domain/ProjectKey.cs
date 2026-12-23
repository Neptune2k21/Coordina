using Coordina.Api.Shared.Text;

namespace Coordina.Api.Modules.Projects.Domain;

/// <summary>
/// The short code that starts the identifiers of a project's cards, as WEB in
/// WEB-12: capitals and digits, a letter first, unique in the workspace.
/// </summary>
internal static class ProjectKey
{
  public const int MinLength = 2;

  public const int MaxLength = 8;

  private const int InitialsLength = 4;

  private const int ShortenedLength = 3;

  private const string Fallback = "PRJ";

  public static string Normalize(string key)
  {
    ArgumentNullException.ThrowIfNull(key);

    return key.Trim().ToUpperInvariant();
  }

  public static bool IsValid(string key)
  {
    ArgumentNullException.ThrowIfNull(key);

    return key.Length is >= MinLength and <= MaxLength
      && char.IsAsciiLetterUpper(key[0])
      && key.All(letter => char.IsAsciiLetterUpper(letter) || char.IsAsciiDigit(letter));
  }

  /// <summary>
  /// A key for a project of this name that no other project has: the initials
  /// of its words, or the first letters of a single word, then a digit when taken.
  /// </summary>
  public static string Suggest(string name, IReadOnlyCollection<string> taken)
  {
    ArgumentNullException.ThrowIfNull(name);
    ArgumentNullException.ThrowIfNull(taken);

    var root = RootOf(name);

    if (!taken.Contains(root))
    {
      return root;
    }

    return Enumerable.Range(2, taken.Count + 1)
      .Select(number => $"{root}{number}")
      .First(key => !taken.Contains(key));
  }

  private static string RootOf(string name)
  {
    var words = string.Concat(TextNormalizer.Fold(name)
        .Select(letter => char.IsAsciiLetterOrDigit(letter) ? char.ToUpperInvariant(letter) : ' '))
      .Split(' ', StringSplitOptions.RemoveEmptyEntries);
    var initials = FromFirstLetter(string.Concat(words.Take(InitialsLength).Select(word => word[0])));

    if (initials.Length >= MinLength)
    {
      return initials;
    }

    var letters = FromFirstLetter(string.Concat(words));

    return letters.Length >= MinLength
      ? letters[..Math.Min(letters.Length, ShortenedLength)]
      : Fallback;
  }

  private static string FromFirstLetter(string text) =>
    text.TrimStart('0', '1', '2', '3', '4', '5', '6', '7', '8', '9');
}
