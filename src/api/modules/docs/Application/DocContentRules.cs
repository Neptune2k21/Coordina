using System.Text;
using System.Text.Json;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// The shape every stored document keeps: the editor's JSON, a tree of nodes
/// that each have a type and may have attributes, marks, text or children.
/// Which node types exist is the editor's business; the API only refuses what
/// could not be a document, and what could harm the person who opens it.
/// </summary>
internal static class DocContentRules
{
  public const int SchemaVersion = 1;

  public const int MaxBytes = 2_000_000;

  public const int MaxDepth = 64;

  public const int MaxTypeLength = 64;

  private const string Field = "Content";

  private static readonly HashSet<string> NodeKeys =
    new(["type", "attrs", "content", "marks", "text"], StringComparer.Ordinal);

  private static readonly HashSet<string> SafeSchemes =
    new(["http", "https", "mailto"], StringComparer.OrdinalIgnoreCase);

  public static ValidationErrors Validate(JsonElement? content, int? schemaVersion)
  {
    var errors = new ValidationErrors();

    if (schemaVersion is null)
    {
      errors.Add("SchemaVersion", "Schema version is required.");
    }
    else if (schemaVersion != SchemaVersion)
    {
      errors.Add(
        "SchemaVersion",
        $"This editor writes schema version {schemaVersion}, the API expects {SchemaVersion}. Reload the page.");
    }

    if (content is not { ValueKind: JsonValueKind.Object } document)
    {
      return errors.Add(Field, "Content must be a document object.");
    }

    if (Encoding.UTF8.GetByteCount(document.GetRawText()) > MaxBytes)
    {
      return errors.Add(Field, $"Content must be {MaxBytes / 1_000_000} MB or less.");
    }

    if (!document.TryGetProperty("type", out var type)
      || type.ValueKind != JsonValueKind.String
      || type.GetString() != "doc")
    {
      return errors.Add(Field, "Content must be a document of type \"doc\".");
    }

    return Problem(document, 1) is { } problem
      ? errors.Add(Field, problem)
      : errors;
  }

  private static string? Problem(JsonElement node, int depth)
  {
    if (depth > MaxDepth)
    {
      return $"Content must nest {MaxDepth} levels or fewer.";
    }

    if (node.ValueKind != JsonValueKind.Object)
    {
      return "Every node must be an object.";
    }

    foreach (var property in node.EnumerateObject())
    {
      if (!NodeKeys.Contains(property.Name))
      {
        return $"Nodes only have {string.Join(", ", NodeKeys)}; \"{property.Name}\" is not one of them.";
      }
    }

    if (!node.TryGetProperty("type", out var type)
      || type.ValueKind != JsonValueKind.String
      || string.IsNullOrWhiteSpace(type.GetString())
      || type.GetString()!.Length > MaxTypeLength)
    {
      return $"Every node needs a type of {MaxTypeLength} characters or fewer.";
    }

    return Shape(node, type.GetString()!) ?? ChildrenProblem(node, depth);
  }

  private static string? Shape(JsonElement node, string type)
  {
    if (node.TryGetProperty("attrs", out var attrs) && attrs.ValueKind != JsonValueKind.Object)
    {
      return "A node's attrs must be an object.";
    }

    if (type is "image" or "file"
      && !(node.TryGetProperty("attrs", out var file)
        && file.TryGetProperty("fileId", out var fileId)
        && fileId.ValueKind == JsonValueKind.String
        && fileId.TryGetGuid(out _)))
    {
      return "Images and files need the fileId they were uploaded under.";
    }

    if (node.TryGetProperty("text", out var text)
      && (type != "text" || text.ValueKind != JsonValueKind.String))
    {
      return "Only text nodes have text, and it must be a string.";
    }

    if (type == "text" && node.TryGetProperty("content", out _))
    {
      return "A text node has no content.";
    }

    if (node.TryGetProperty("marks", out var marks))
    {
      if (marks.ValueKind != JsonValueKind.Array)
      {
        return "A node's marks must be an array.";
      }

      foreach (var mark in marks.EnumerateArray())
      {
        if (mark.ValueKind != JsonValueKind.Object
          || !mark.TryGetProperty("type", out var markType)
          || markType.ValueKind != JsonValueKind.String)
        {
          return "Every mark must be an object with a type.";
        }

        if (markType.GetString() == "link" && !HasSafeHref(mark))
        {
          return "Links go to web addresses (http, https), email (mailto) or paths.";
        }
      }
    }

    return null;
  }

  private static bool HasSafeHref(JsonElement mark) =>
    mark.TryGetProperty("attrs", out var attrs)
    && attrs.ValueKind == JsonValueKind.Object
    && attrs.TryGetProperty("href", out var href)
    && href.ValueKind == JsonValueKind.String
    && IsSafeHref(href.GetString()!);

  /// <summary>
  /// Whether following a link only ever opens a page or an email, never runs a
  /// script. Browsers skip control characters and spaces in a scheme, so
  /// "java\nscript:" counts as "javascript:".
  /// </summary>
  public static bool IsSafeHref(string href)
  {
    ArgumentNullException.ThrowIfNull(href);

    var address = string.Concat(href.Where(character => !char.IsControl(character) && !char.IsWhiteSpace(character)));
    var schemeEnd = address.IndexOfAny([':', '/', '?', '#']);

    return schemeEnd < 0
      || address[schemeEnd] != ':'
      || SafeSchemes.Contains(address[..schemeEnd]);
  }

  private static string? ChildrenProblem(JsonElement node, int depth)
  {
    if (!node.TryGetProperty("content", out var children))
    {
      return null;
    }

    if (children.ValueKind != JsonValueKind.Array)
    {
      return "A node's content must be an array.";
    }

    foreach (var child in children.EnumerateArray())
    {
      if (Problem(child, depth + 1) is { } problem)
      {
        return problem;
      }
    }

    return null;
  }
}
