using System.Text.Json;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>Reading a node of a stored document, whose shape <see cref="DocContentRules"/> has checked.</summary>
internal static class DocNode
{
  public static string? TypeOf(JsonElement node) =>
    node.TryGetProperty("type", out var type) ? type.GetString() : null;

  public static JsonElement.ArrayEnumerator ChildrenOf(JsonElement node) =>
    node.TryGetProperty("content", out var children) && children.ValueKind == JsonValueKind.Array
      ? children.EnumerateArray()
      : default;

  public static string? TextAttribute(JsonElement node, string name) =>
    node.TryGetProperty("attrs", out var attributes)
    && attributes.TryGetProperty(name, out var value)
    && value.ValueKind == JsonValueKind.String
      ? value.GetString()
      : null;
}
