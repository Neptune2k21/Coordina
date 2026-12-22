namespace Coordina.Api.Integration.Tests.Support;

/// <summary>Document nodes as the editor writes them, to build pages in a line.</summary>
public static class DocNodes
{
  public static object Text(string text) => new { type = "text", text };

  public static object Paragraph(params object[] content) => new { type = "paragraph", content };

  public static object Mention(string kind, string id, string? label = null) =>
    new { type = "mention", attrs = new { kind, id, label } };

  public static object Decision(string? date, string? authorId, params object[] content) =>
    new { type = "decision", attrs = new { date, authorId }, content = new[] { Paragraph(content) } };
}
