namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>What a document says, without its layout: what the search reads.</summary>
internal sealed record DocText(string Headings, string Body)
{
  /// <summary>
  /// About 17,000 words. PostgreSQL refuses to index a text whose words take
  /// more than 1 MB, which would refuse the save with it.
  /// </summary>
  public const int MaxLength = 100_000;

  public static readonly DocText Empty = new(string.Empty, string.Empty);
}
