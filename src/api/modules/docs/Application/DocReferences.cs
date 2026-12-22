using System.Globalization;
using System.Text;
using System.Text.Json;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Finds what a document mentions, for the index behind the backlinks.</summary>
internal static class DocReferences
{
  public const int MaxExcerptLength = 240;

  /// <summary>Past this many, a page's other mentions are left out of the index.</summary>
  public const int MaxPerPage = 1000;

  public const string DateFormat = "yyyy-MM-dd";

  public static IReadOnlyList<DocReference> Of(string? content)
  {
    if (content is null)
    {
      return [];
    }

    var found = new List<DocReference>();
    Collect(JsonElement.Parse(content), null, found);

    return [.. found.Distinct().Take(MaxPerPage)];
  }

  private static void Collect(JsonElement node, Decision? decision, List<DocReference> into)
  {
    var type = TypeOf(node);

    if (type == "decision")
    {
      decision = new Decision(
        Excerpt(node),
        new DocDecision(DateAttribute(node, "date"), GuidAttribute(node, "authorId")));
    }
    else if (type == "cardList" && GuidAttribute(node, "milestoneId") is { } milestoneId)
    {
      into.Add(new DocReference(DocReferenceKind.Card, milestoneId, string.Empty, null));
    }

    // Read once per block, and only for a block that mentions something.
    string? excerpt = null;

    foreach (var child in ChildrenOf(node))
    {
      if (TypeOf(child) != "mention")
      {
        Collect(child, decision, into);
      }
      else if (EnumCode.TryParse<DocReferenceKind>(TextAttribute(child, "kind"), out var kind)
        && GuidAttribute(child, "id") is { } targetId)
      {
        excerpt ??= decision?.Text ?? Excerpt(node);
        into.Add(new DocReference(kind, targetId, excerpt, decision?.Details));
      }
    }
  }

  private static string Excerpt(JsonElement node)
  {
    var text = new StringBuilder();
    AppendText(node, text);

    var words = string.Join(' ', text.ToString().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

    if (words.Length <= MaxExcerptLength)
    {
      return words;
    }

    var end = MaxExcerptLength - 1;
    // Never cut a character written as two in half.
    return string.Concat(words.AsSpan(0, char.IsHighSurrogate(words[end - 1]) ? end - 1 : end), "…");
  }

  private static void AppendText(JsonElement node, StringBuilder into)
  {
    // The text of a long block past the excerpt is never shown.
    if (into.Length > MaxExcerptLength * 4)
    {
      return;
    }

    switch (TypeOf(node))
    {
      case "text":
        into.Append(node.TryGetProperty("text", out var text) ? text.GetString() : null);
        return;
      // A page's title is not for everyone who reads this one.
      case "mention":
        into.Append(TextAttribute(node, "kind") == "page" ? "a page" : TextAttribute(node, "label"));
        return;
      default:
        foreach (var child in ChildrenOf(node))
        {
          AppendText(child, into);
        }

        into.Append(' ');
        return;
    }
  }

  private static string? TypeOf(JsonElement node) =>
    node.TryGetProperty("type", out var type) ? type.GetString() : null;

  private static JsonElement.ArrayEnumerator ChildrenOf(JsonElement node) =>
    node.TryGetProperty("content", out var children) && children.ValueKind == JsonValueKind.Array
      ? children.EnumerateArray()
      : default;

  private static string? TextAttribute(JsonElement node, string name) =>
    node.TryGetProperty("attrs", out var attributes)
    && attributes.TryGetProperty(name, out var value)
    && value.ValueKind == JsonValueKind.String
      ? value.GetString()
      : null;

  private static Guid? GuidAttribute(JsonElement node, string name) =>
    Guid.TryParse(TextAttribute(node, name), out var id) ? id : null;

  private static DateOnly? DateAttribute(JsonElement node, string name) =>
    DateOnly.TryParseExact(
      TextAttribute(node, name),
      DateFormat,
      CultureInfo.InvariantCulture,
      DateTimeStyles.None,
      out var date)
      ? date
      : null;

  private sealed record Decision(string Text, DocDecision Details);
}
