using System.Globalization;
using System.Text.Json;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// What the nodes tied to the project must carry: mentions, card lists,
/// decisions, images and files all point at something by its id.
/// </summary>
internal static class DocLinkedNodeRules
{
  public const int MaxLabelLength = 300;

  public static string? Problem(JsonElement node, string type) => type switch
  {
    "image" or "file" when !HasId(node, "fileId") =>
      "Images and files need the fileId they were uploaded under.",
    "mention" when !HasKind(node) || !HasId(node, "id") =>
      "A mention needs a kind (person, card or page) and the id of what it mentions.",
    "mention" when Attribute(node, "label") is { ValueKind: JsonValueKind.String } label && label.GetString()!.Length > MaxLabelLength =>
      $"A mention's label must be {MaxLabelLength} characters or fewer.",
    "cardList" when !IsIdOrNull(node, "milestoneId") || !IsIdOrNull(node, "listId") || !IsIdOrNull(node, "assigneeId") =>
      "A card list filters by the ids of a milestone, a list and an assignee.",
    "decision" when !IsDateOrNull(node, "date") || !IsIdOrNull(node, "authorId") =>
      $"A decision has a date ({DocReferences.DateFormat}) and the id of its author.",
    _ => null
  };

  private static JsonElement? Attribute(JsonElement node, string name) =>
    node.TryGetProperty("attrs", out var attributes)
    && attributes.TryGetProperty(name, out var value)
    && value.ValueKind != JsonValueKind.Null
      ? value
      : null;

  private static bool HasId(JsonElement node, string name) =>
    Attribute(node, name) is { ValueKind: JsonValueKind.String } value && value.TryGetGuid(out _);

  private static bool IsIdOrNull(JsonElement node, string name) =>
    Attribute(node, name) is null || HasId(node, name);

  private static bool HasKind(JsonElement node) =>
    Attribute(node, "kind") is { ValueKind: JsonValueKind.String } kind
    && EnumCode.TryParse<DocReferenceKind>(kind.GetString(), out _);

  private static bool IsDateOrNull(JsonElement node, string name) =>
    Attribute(node, name) is not { } value
    || (value.ValueKind == JsonValueKind.String
      && DateOnly.TryParseExact(value.GetString(), DocReferences.DateFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out _));
}
