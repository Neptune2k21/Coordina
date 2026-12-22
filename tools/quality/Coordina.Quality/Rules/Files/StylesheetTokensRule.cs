using System.Text.RegularExpressions;
using Coordina.Quality.Checks;

namespace Coordina.Quality.Rules.Files;

/// <summary>
/// The stylesheet side of the web app's ESLint conventions, which only read
/// TypeScript: colours and easings come from the theme.
/// </summary>
internal sealed partial class StylesheetTokensRule : Rule
{
  /// <summary>Where the theme's own values are written.</summary>
  private static readonly string[] ThemeFiles =
    ["src/web/src/styles/tokens.css", "src/web/src/index.css", "src/web/src/shadcn.css"];

  public override RuleInfo Info { get; } = new(
    "CQ2002",
    "Stylesheets take colours and easings from the theme",
    Severity.Error,
    "A colour written in place does not follow the dark theme, and an easing written in place makes one screen move unlike the others. The Feutre tokens in src/web/src/styles/tokens.css and index.css hold both.");

  public override bool AppliesTo(SourceFile file) =>
    RepositoryPaths.IsStylesheet(file.Path) && !ThemeFiles.Contains(file.Path);

  public override IEnumerable<Violation> Check(SourceFile file)
  {
    // Blanked rather than removed, so lines keep their number.
    var code = CommentPattern().Replace(file.Text, comment => NotNewLinePattern().Replace(comment.Value, " "));
    var lines = code.Split('\n');

    for (var index = 0; index < lines.Length; index++)
    {
      foreach (Match color in ColorPattern().Matches(lines[index]))
      {
        yield return At(file, index + 1, $"Use a Feutre token such as var(--moss) instead of '{color.Value}'.");
      }

      if (lines[index].Contains("cubic-bezier(", StringComparison.Ordinal))
      {
        yield return At(file, index + 1, "Use var(--ease-out), var(--ease-spring) or var(--ease-spring-soft) instead of a cubic-bezier.");
      }
    }
  }

  // After a colon, so an id selector such as #add is not taken for a colour.
  [GeneratedRegex(@"(?<=:.*)(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\((?!from\b)[^)]*\))")]
  private static partial Regex ColorPattern();

  [GeneratedRegex(@"/\*.*?\*/", RegexOptions.Singleline)]
  private static partial Regex CommentPattern();

  [GeneratedRegex(@"[^\n]")]
  private static partial Regex NotNewLinePattern();
}
