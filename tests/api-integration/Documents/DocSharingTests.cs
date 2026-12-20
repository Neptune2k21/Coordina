using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

public sealed class DocSharingTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private static readonly object Document = new { type = "doc", content = new[] { new { type = "paragraph" } } };

  [Fact]
  public async Task APrivatePage_IsHiddenFromMembersButNotFromOwners()
  {
    var (docs, author, other) = await TeamAsync();
    var secret = await docs.CreateAsync("Secret", access: "INVITED_ONLY", token: author.AccessToken);
    await docs.CreateAsync("Inside", secret.Id, token: author.AccessToken);
    await docs.CreateAsync("Shared", token: author.AccessToken);

    using var direct = await docs.SendAsync(HttpMethod.Get, $"/{secret.Id}", token: other.AccessToken);
    var ownerTree = await docs.TreeAsync();

    Assert.Equal(["Shared"], await docs.VisibleTitlesAsync(other.AccessToken));
    Assert.Equal(["Secret", "Inside", "Shared"], await docs.VisibleTitlesAsync(author.AccessToken));
    Assert.Equal(HttpStatusCode.NotFound, direct.StatusCode);
    Assert.Equal(["Secret", "Inside", "Shared"], ownerTree.Pages.Select(page => page.Title));
    Assert.All(ownerTree.Pages, page => Assert.Equal("MANAGE", page.Permission));
  }

  [Fact]
  public async Task InvitedPeople_GetWhatTheirInvitationSays()
  {
    var (docs, author, other) = await TeamAsync();
    var draft = await docs.CreateAsync("Draft", access: "INVITED_ONLY", token: author.AccessToken);
    await docs.CreateAsync("Draft detail", draft.Id, token: author.AccessToken);

    await docs.ShareAsync(draft.Id, "INVITED_ONLY", [new { userId = other.User.Id, permission = "VIEW" }], author.AccessToken);
    var asViewer = (await docs.TreeAsync(other.AccessToken)).Pages;
    using var saveAsViewer = await SaveAsync(docs, draft.Id, other.AccessToken);
    await docs.ShareAsync(draft.Id, "INVITED_ONLY", [new { userId = other.User.Id, permission = "EDIT" }], author.AccessToken);
    using var saveAsEditor = await SaveAsync(docs, draft.Id, other.AccessToken);
    var sharing = await docs.SendForAsync<DocSharingResponse>(HttpMethod.Get, $"/{draft.Id}/sharing", token: other.AccessToken);

    Assert.Equal(["Draft", "Draft detail"], asViewer.Select(page => page.Title));
    Assert.All(asViewer, page => Assert.Equal("VIEW", page.Permission));
    Assert.Equal(HttpStatusCode.Forbidden, saveAsViewer.StatusCode);
    Assert.Equal(HttpStatusCode.OK, saveAsEditor.StatusCode);
    Assert.Equal("INVITED_ONLY", sharing.Access);
    Assert.Equal([(other.User.Id, "EDIT")], sharing.People.Select(person => (person.UserId, person.Permission)));
  }

  [Fact]
  public async Task AProjectViewPage_IsReadByEveryoneAndChangedByItsAuthor()
  {
    var (docs, author, other) = await TeamAsync();
    var guide = await docs.CreateAsync("Guide", access: "PROJECT_VIEW", token: author.AccessToken);

    var asOther = (await docs.TreeAsync(other.AccessToken)).Pages.Single();
    using var rename = await docs.SendAsync(HttpMethod.Patch, $"/{guide.Id}", new { title = "Mine now" }, other.AccessToken);
    using var addChild = await docs.SendAsync(HttpMethod.Post, "", new { title = "Child", parentId = guide.Id }, other.AccessToken);
    using var trash = await docs.SendAsync(HttpMethod.Delete, $"/{guide.Id}", token: other.AccessToken);
    using var saveAsAuthor = await SaveAsync(docs, guide.Id, author.AccessToken);

    Assert.Equal(("PROJECT_VIEW", "VIEW"), (asOther.Access, asOther.Permission));
    Assert.Equal(HttpStatusCode.Forbidden, rename.StatusCode);
    Assert.Equal(HttpStatusCode.Forbidden, addChild.StatusCode);
    Assert.Equal(HttpStatusCode.Forbidden, trash.StatusCode);
    Assert.Equal(HttpStatusCode.OK, saveAsAuthor.StatusCode);
  }

  [Fact]
  public async Task Sharing_IsChangedOnlyByTheAuthorOrTheOwners()
  {
    var (docs, author, other) = await TeamAsync();
    var page = await docs.CreateAsync("Plan", token: author.AccessToken);

    using var byEditor = await docs.SendAsync(HttpMethod.Put, $"/{page.Id}/sharing", new { access = "INVITED_ONLY" }, other.AccessToken);
    var byOwner = await docs.ShareAsync(page.Id, "PROJECT_VIEW");

    Assert.Equal(HttpStatusCode.Forbidden, byEditor.StatusCode);
    Assert.Equal("PROJECT_VIEW", byOwner.Access);
  }

  [Fact]
  public async Task Sharing_RefusesStrangersManagersAndRepeats()
  {
    var (docs, author, _) = await TeamAsync();
    var stranger = await Api.RegisterAsync("Stranger");
    var page = await docs.CreateAsync("Plan", token: author.AccessToken);

    using var withStranger = await SendSharingAsync(docs, page.Id, new { userId = stranger.User.Id, permission = "VIEW" });
    using var asManager = await SendSharingAsync(docs, page.Id, new { userId = docs.Owner.User.Id, permission = "MANAGE" });
    using var twice = await SendSharingAsync(
      docs,
      page.Id,
      new { userId = author.User.Id, permission = "VIEW" },
      new { userId = author.User.Id, permission = "EDIT" });
    using var noAccess = await docs.SendAsync(HttpMethod.Put, $"/{page.Id}/sharing", new { people = Array.Empty<object>() });

    await ApiAssert.ValidationErrorAsync(withStranger, "People");
    await ApiAssert.ValidationErrorAsync(asManager, "People");
    await ApiAssert.ValidationErrorAsync(twice, "People");
    await ApiAssert.ValidationErrorAsync(noAccess, "Access");
  }

  [Fact]
  public async Task Positions_CountOnlyThePagesTheUserSees()
  {
    var (docs, author, other) = await TeamAsync();
    await docs.CreateAsync("Private", access: "INVITED_ONLY", token: author.AccessToken);
    await docs.CreateAsync("First", token: author.AccessToken);
    await docs.CreateAsync("Second", token: author.AccessToken);

    await docs.CreateAsync("Between", position: 1, token: other.AccessToken);

    Assert.Equal(["First", "Between", "Second"], await docs.VisibleTitlesAsync(other.AccessToken));
    Assert.Equal(["Private", "First", "Between", "Second"], await docs.VisibleTitlesAsync(author.AccessToken));
  }

  [Fact]
  public async Task LeavingTheWorkspace_WithdrawsInvitations()
  {
    var (docs, author, other) = await TeamAsync();
    var draft = await docs.CreateAsync("Draft", access: "INVITED_ONLY", token: author.AccessToken);
    await docs.ShareAsync(draft.Id, "INVITED_ONLY", [new { userId = other.User.Id, permission = "EDIT" }], author.AccessToken);

    using var removed = await Api.SendAsync(
      HttpMethod.Delete,
      $"/workspaces/{docs.Workspace.Id}/members/{other.User.Id}",
      docs.Owner.AccessToken);
    var invite = await Api.CreateInviteAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    await Api.JoinWorkspaceAsync(other.AccessToken, invite.Code);

    Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
    Assert.Empty(await docs.VisibleTitlesAsync(other.AccessToken));
    Assert.Empty((await docs.SendForAsync<DocSharingResponse>(HttpMethod.Get, $"/{draft.Id}/sharing")).People);
  }

  /// <summary>The owner's project, with two members: an author and someone else.</summary>
  private async Task<(DocScope Docs, AuthResponse Author, AuthResponse Other)> TeamAsync()
  {
    var docs = await DocScope.CreateAsync(Api);
    var author = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Author");
    var other = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Other");

    return (docs, author, other);
  }

  private static Task<HttpResponseMessage> SaveAsync(DocScope docs, string pageId, string token) =>
    docs.SendAsync(HttpMethod.Put, $"/{pageId}/content", new { content = Document, schemaVersion = 1, baseRevision = 1 }, token);

  private static Task<HttpResponseMessage> SendSharingAsync(DocScope docs, string pageId, params object[] people) =>
    docs.SendAsync(HttpMethod.Put, $"/{pageId}/sharing", new { access = "PROJECT_EDIT", people });
}
