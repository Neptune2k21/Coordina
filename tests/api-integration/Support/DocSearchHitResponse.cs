namespace Coordina.Api.Integration.Tests.Support;

public sealed record DocSearchHitResponse(
  DocPageSummaryResponse Page,
  string[] Path,
  DocExcerptPartResponse[] Excerpt)
{
  /// <summary>The words of the passage that were found.</summary>
  public string[] Found => [.. Excerpt.Where(part => part.IsMatch).Select(part => part.Text)];
}

public sealed record DocExcerptPartResponse(string Text, bool IsMatch);
