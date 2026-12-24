using System.Text;
using System.Text.Json;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Reads the text of a document, one block a line, for the search.</summary>
internal static class DocTextReader
{
  public static DocText Read(string? content)
  {
    if (content is null)
    {
      return DocText.Empty;
    }

    var headings = new StringBuilder();
    var body = new StringBuilder();
    Append(JsonElement.Parse(content), headings, body);

    return new DocText(Tidy(headings), Tidy(body));
  }

  private static void Append(JsonElement node, StringBuilder headings, StringBuilder into)
  {
    if (into.Length > DocText.MaxLength)
    {
      return;
    }

    var type = DocNode.TypeOf(node);

    switch (type)
    {
      case "text":
        into.Append(node.TryGetProperty("text", out var text) ? text.GetString() : null);
        return;
      // A page's title is not for everyone who reads this one.
      case "mention":
        into.Append(DocNode.TextAttribute(node, "kind") == "page" ? null : DocNode.TextAttribute(node, "label"));
        return;
      case "hardBreak":
        into.Append(' ');
        return;
      case "image" or "file":
        into.Append(DocNode.TextAttribute(node, "name"));
        break;
      default:
        foreach (var child in DocNode.ChildrenOf(node))
        {
          Append(child, headings, type == "heading" ? headings : into);
        }

        break;
    }

    (type == "heading" ? headings : into).Append('\n');
  }

  // Control characters are left out: the search marks what it found with two of them.
  private static string Tidy(StringBuilder text)
  {
    var tidy = new StringBuilder(text.Length);

    foreach (var character in text.ToString())
    {
      if (tidy.Length == DocText.MaxLength)
      {
        break;
      }

      var isBreak = character == '\n';

      if (isBreak ? tidy.Length > 0 && tidy[^1] != '\n' : !char.IsControl(character))
      {
        tidy.Append(character);
      }
    }

    // Never keep half of a character written as two.
    if (tidy.Length > 0 && char.IsHighSurrogate(tidy[^1]))
    {
      tidy.Length--;
    }

    return tidy.ToString().TrimEnd();
  }
}
