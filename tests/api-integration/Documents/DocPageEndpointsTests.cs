using System.Net;
using System.Text.Json;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

public sealed class DocPageEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private static readonly object Paragraph = new
  {
    type = "doc",
    content = new object[]
    {
      new { type = "paragraph", content = new object[] { new { type = "text", text = "Hello", marks = new object[] { new { type = "bold" } } } } }
    }
  };

  [Fact]
  public async Task CreatePage_StartsBlankAtRevisionOne()
  {
    var docs = await DocScope.CreateAsync(Api);

    var page = await docs.SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { title = "Roadmap" });

    Assert.Equal("PAGE", page.Page.Kind);
    Assert.Equal("Roadmap", page.Page.Title);
    Assert.Equal("READABLE", page.Page.Width);
    Assert.Null(page.Page.ParentId);
    Assert.Equal(docs.Owner.User.Id, page.Page.CreatedById);
    Assert.Equal(1, page.Revision);
    Assert.Equal(1, page.SchemaVersion);
    Assert.Equal("""{"type":"doc","content":[{"type":"paragraph"}]}""", page.Content!.Value.GetRawText());
  }

  [Fact]
  public async Task CreatePage_FromTemplate_TakesItsTitleIconAndDocument()
  {
    var docs = await DocScope.CreateAsync(Api);
    var templates = await Api.SendForAsync<DocTemplateResponse[]>(HttpMethod.Get, "/doc-templates", docs.Owner.AccessToken);

    var page = await docs.SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { template = "MEETING_NOTES" });

    Assert.Equal(["SPEC", "MEETING_NOTES", "DECISION_RECORD", "GUIDE"], templates.Select(template => template.Template));
    Assert.Equal("Meeting notes", page.Page.Title);
    Assert.Equal(templates[1].Icon, page.Page.Icon);
    var headings = page.Content!.Value.GetProperty("content").EnumerateArray()
      .Where(node => node.GetProperty("type").GetString() == "heading")
      .Select(node => node.GetProperty("content")[0].GetProperty("text").GetString());
    Assert.Equal(["Attendees", "Agenda", "Notes", "Action items"], headings);
  }

  [Fact]
  public async Task CreateFolder_HasNoDocumentAndNoTemplate()
  {
    var docs = await DocScope.CreateAsync(Api);

    var folder = await docs.SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { kind = "FOLDER", title = "Specs" });
    using var withTemplate = await docs.SendAsync(HttpMethod.Post, "", new { kind = "FOLDER", template = "SPEC" });
    using var save = await docs.SendAsync(
      HttpMethod.Put,
      $"/{folder.Page.Id}/content",
      new { content = Paragraph, schemaVersion = 1, baseRevision = 1 });

    Assert.Equal("FOLDER", folder.Page.Kind);
    Assert.Null(folder.Content);
    await ApiAssert.ValidationErrorAsync(withTemplate, "Template");
    Assert.Equal(HttpStatusCode.Conflict, save.StatusCode);
  }

  [Fact]
  public async Task CreatePage_UnderAParentAtAPosition_ShiftsItsSiblings()
  {
    var docs = await DocScope.CreateAsync(Api);
    var folder = await docs.CreateAsync("Specs", kind: "FOLDER");
    await docs.CreateAsync("Billing", folder.Id);
    await docs.CreateAsync("Search", folder.Id);

    await docs.CreateAsync("Auth", folder.Id, position: 0);
    using var missingParent = await docs.SendAsync(HttpMethod.Post, "", new { title = "Lost", parentId = Guid.NewGuid() });

    Assert.Equal(["Auth", "Billing", "Search"], await docs.TitlesUnderAsync(folder.Id));
    Assert.Equal(["Specs"], await docs.TitlesUnderAsync());
    await ApiAssert.ValidationErrorAsync(missingParent, "ParentId");
  }

  [Fact]
  public async Task SaveContent_KeepsTheDocumentAndRefusesAStaleRevision()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");

    var saved = await docs.SendForAsync<DocContentSavedResponse>(
      HttpMethod.Put,
      $"/{page.Id}/content",
      new { content = Paragraph, schemaVersion = 1, baseRevision = 1 });
    using var stale = await docs.SendAsync(
      HttpMethod.Put,
      $"/{page.Id}/content",
      new { content = Paragraph, schemaVersion = 1, baseRevision = 1 });
    var read = await docs.GetAsync(page.Id);

    Assert.Equal(2, saved.Revision);
    Assert.Equal(HttpStatusCode.Conflict, stale.StatusCode);
    Assert.Equal(2, read.Revision);
    Assert.Equal("Hello", read.Content!.Value.GetProperty("content")[0].GetProperty("content")[0].GetProperty("text").GetString());
  }

  public static TheoryData<string> MalformedDocuments => new()
  {
    """{"type":"paragraph"}""",
    """{"type":"doc","content":{}}""",
    """{"type":"doc","content":[{"content":[]}]}""",
    """{"type":"doc","content":[{"type":"paragraph","style":"red"}]}""",
    """{"type":"doc","content":[{"type":"paragraph","text":"loose"}]}""",
    """{"type":"doc","content":[{"type":"paragraph","attrs":[]}]}""",
    """{"type":"doc","content":[{"type":"text","text":"x","marks":[{}]}]}""",
    """[]""",
  };

  [Theory]
  [MemberData(nameof(MalformedDocuments))]
  public async Task SaveContent_RefusesWhatCannotBeADocument(string document)
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");

    using var response = await docs.SendAsync(
      HttpMethod.Put,
      $"/{page.Id}/content",
      new { content = JsonElement.Parse(document), schemaVersion = 1, baseRevision = 1 });

    await ApiAssert.ValidationErrorAsync(response, "Content");
  }

  [Fact]
  public async Task SaveContent_RefusesAnotherSchemaVersionOrNoRevision()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Notes");

    using var newer = await docs.SendAsync(HttpMethod.Put, $"/{page.Id}/content", new { content = Paragraph, schemaVersion = 2, baseRevision = 1 });
    using var noRevision = await docs.SendAsync(HttpMethod.Put, $"/{page.Id}/content", new { content = Paragraph, schemaVersion = 1 });

    await ApiAssert.ValidationErrorAsync(newer, "SchemaVersion");
    await ApiAssert.ValidationErrorAsync(noRevision, "BaseRevision");
  }

  [Fact]
  public async Task UpdatePage_ChangesOnlyWhatIsSent()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { title = "Plan", icon = "ph:compass" });

    var wide = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Page.Id}", new { width = "FULL" });
    var renamed = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Page.Id}", new { title = "  Launch plan  ", icon = "" });
    using var nothing = await docs.SendAsync(HttpMethod.Patch, $"/{page.Page.Id}", new { });

    Assert.Equal("Plan", wide.Title);
    Assert.Equal("ph:compass", wide.Icon);
    Assert.Equal("FULL", wide.Width);
    Assert.Equal("Launch plan", renamed.Title);
    Assert.Null(renamed.Icon);
    Assert.Equal("FULL", renamed.Width);
    await ApiAssert.ValidationErrorAsync(nothing, "Title");
  }

  [Fact]
  public async Task Tree_ListsPagesAfterTheirParentWithTheUsersFavouritesAndRecentPages()
  {
    var docs = await DocScope.CreateAsync(Api);
    var specs = await docs.CreateAsync("Specs", kind: "FOLDER");
    var billing = await docs.CreateAsync("Billing", specs.Id);
    var notes = await docs.CreateAsync("Notes");
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);

    using var favourite = await docs.SendAsync(HttpMethod.Put, $"/{notes.Id}/favourite");
    using var again = await docs.SendAsync(HttpMethod.Put, $"/{notes.Id}/favourite");
    using var first = await docs.SendAsync(HttpMethod.Post, $"/{billing.Id}/visit");
    using var second = await docs.SendAsync(HttpMethod.Post, $"/{notes.Id}/visit");
    var tree = await docs.TreeAsync();
    var memberTree = await docs.TreeAsync(member.AccessToken);
    using var unfavourite = await docs.SendAsync(HttpMethod.Delete, $"/{notes.Id}/favourite");

    Assert.Equal(["Specs", "Billing", "Notes"], tree.Pages.Select(page => page.Title));
    Assert.Equal([notes.Id], tree.FavouriteIds);
    Assert.Equal([notes.Id, billing.Id], tree.RecentIds);
    Assert.Empty(memberTree.FavouriteIds);
    Assert.Empty(memberTree.RecentIds);
    Assert.Empty((await docs.TreeAsync()).FavouriteIds);
  }
}
