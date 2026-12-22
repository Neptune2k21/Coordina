namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>
/// A page's cover: one of the Feutre gradients (<c>gradient:moss</c>) or an
/// image uploaded to the page (<c>file:{id}</c>).
/// </summary>
internal static class DocCover
{
  public const int MaxLength = 64;

  public static readonly IReadOnlySet<string> Gradients = new HashSet<string>(
    ["moss", "sky", "dusk", "sand", "rose", "slate"],
    StringComparer.Ordinal);

  public static string? GradientOf(string cover) =>
    cover.StartsWith("gradient:", StringComparison.Ordinal) && Gradients.Contains(cover[9..]) ? cover[9..] : null;

  public static Guid? FileOf(string cover) =>
    cover.StartsWith("file:", StringComparison.Ordinal) && Guid.TryParse(cover[5..], out var id) ? id : null;
}
