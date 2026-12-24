namespace Coordina.Api.Modules.Docs.Infrastructure;

/// <summary>What the pages' index and the searches must agree on.</summary>
internal static class DocSearchSql
{
  /// <summary>PostgreSQL text search configurations made by the migrations: words as written, then French and English stems, all without accents.</summary>
  public static readonly IReadOnlyList<string> Configurations = ["doc_exact", "doc_french", "doc_english"];

  /// <summary>
  /// Signs that end a word. PostgreSQL would keep "node.js" as one word and read
  /// "WEB-12" as a negative number, so they are set apart before it reads a text.
  /// </summary>
  public const string Signs = "[!-/:-@[-`{-~’«»…]+";
}
