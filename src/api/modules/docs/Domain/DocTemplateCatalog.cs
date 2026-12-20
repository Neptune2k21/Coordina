using System.Text.Json.Nodes;

namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>
/// The only definition of page templates. The API creates pages from it and the
/// web app lists them from <c>GET /doc-templates</c>.
/// </summary>
internal static class DocTemplateCatalog
{
  public static IReadOnlyList<DocTemplateDefinition> All { get; } =
  [
    new(
      DocTemplate.Spec,
      "Spec",
      "What to build and why, before the cards.",
      "ph:blueprint",
      Document(
        Section("Problem"),
        Section("Goal"),
        Section("Proposal"),
        Heading("Open questions"),
        TaskList())),
    new(
      DocTemplate.MeetingNotes,
      "Meeting notes",
      "Who came, what was said, who does what next.",
      "ph:notepad",
      Document(
        Heading("Attendees"),
        BulletList(),
        Heading("Agenda"),
        BulletList(),
        Section("Notes"),
        Heading("Action items"),
        TaskList())),
    new(
      DocTemplate.DecisionRecord,
      "Decision record",
      "A decision, the options weighed and what follows from it.",
      "ph:scales",
      Document(
        Section("Context"),
        Section("Decision"),
        Heading("Options considered"),
        BulletList(),
        Section("Consequences"))),
    new(
      DocTemplate.Guide,
      "Guide",
      "How to do something, step by step.",
      "ph:signpost",
      Document(
        Section("Purpose"),
        Heading("Steps"),
        OrderedList(),
        Section("Troubleshooting")))
  ];

  public static DocTemplateDefinition Get(DocTemplate template) =>
    All.Single(definition => definition.Template == template);

  /// <summary>The document of a new blank page: one empty paragraph.</summary>
  public static JsonObject Blank() => Document([Paragraph()]);

  private static JsonObject Document(params JsonNode[][] blocks) =>
    new()
    {
      ["type"] = "doc",
      ["content"] = new JsonArray([.. blocks.SelectMany(block => block)])
    };

  private static JsonNode[] Section(string title) => [.. Heading(title), Paragraph()];

  private static JsonNode[] Heading(string title) =>
  [
    new JsonObject
    {
      ["type"] = "heading",
      ["attrs"] = new JsonObject { ["level"] = 2 },
      ["content"] = new JsonArray(new JsonObject { ["type"] = "text", ["text"] = title })
    }
  ];

  private static JsonObject Paragraph() => new() { ["type"] = "paragraph" };

  private static JsonNode[] BulletList() => [List("bulletList", "listItem")];

  private static JsonNode[] OrderedList() => [List("orderedList", "listItem")];

  private static JsonNode[] TaskList() => [List("taskList", "taskItem")];

  private static JsonObject List(string type, string itemType)
  {
    var item = new JsonObject
    {
      ["type"] = itemType,
      ["content"] = new JsonArray(Paragraph())
    };

    if (itemType == "taskItem")
    {
      item["attrs"] = new JsonObject { ["checked"] = false };
    }

    return new JsonObject
    {
      ["type"] = type,
      ["content"] = new JsonArray(item)
    };
  }
}
