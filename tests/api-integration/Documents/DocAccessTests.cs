using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

public sealed class DocAccessTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task Documents_StayHiddenFromUsersOutsideTheWorkspace()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Private");
    var stranger = await Api.RegisterAsync("Stranger");

    using var tree = await docs.SendAsync(HttpMethod.Get, "", token: stranger.AccessToken);
    using var read = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}", token: stranger.AccessToken);
    using var create = await docs.SendAsync(HttpMethod.Post, "", new { title = "Mine" }, stranger.AccessToken);

    Assert.Equal(HttpStatusCode.NotFound, tree.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, create.StatusCode);
  }

  [Fact]
  public async Task Documents_OfACompletedProject_CanBeReadButNotChanged()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Retro");
    await Api.UpdateProjectAsync(docs.Owner.AccessToken, docs.Workspace.Id, docs.Project.Id, new { status = "COMPLETED" });

    var read = await docs.GetAsync(page.Id);
    using var create = await docs.SendAsync(HttpMethod.Post, "", new { title = "More" });
    using var save = await docs.SendAsync(
      HttpMethod.Put,
      $"/{page.Id}/content",
      new { content = new { type = "doc", content = Array.Empty<object>() }, schemaVersion = 1, baseRevision = 1 });
    using var trash = await docs.SendAsync(HttpMethod.Delete, $"/{page.Id}");
    using var visit = await docs.SendAsync(HttpMethod.Post, $"/{page.Id}/visit");

    Assert.Equal("Retro", read.Page.Title);
    Assert.Equal(HttpStatusCode.Conflict, create.StatusCode);
    Assert.Equal(HttpStatusCode.Conflict, save.StatusCode);
    Assert.Equal(HttpStatusCode.Conflict, trash.StatusCode);
    Assert.Equal(HttpStatusCode.NoContent, visit.StatusCode);
  }

  [Fact]
  public async Task Pages_OfAnotherProject_AreNotFound()
  {
    var docs = await DocScope.CreateAsync(Api);
    var other = await Api.CreateProjectAsync(docs.Owner.AccessToken, docs.Workspace.Id, "Other");
    var page = await docs.CreateAsync("Here");

    using var read = await Api.SendAsync(
      HttpMethod.Get,
      $"/workspaces/{docs.Workspace.Id}/projects/{other.Id}/docs/{page.Id}",
      docs.Owner.AccessToken);
    using var underForeignParent = await Api.SendAsync(
      HttpMethod.Post,
      $"/workspaces/{docs.Workspace.Id}/projects/{other.Id}/docs",
      docs.Owner.AccessToken,
      new { title = "Child", parentId = page.Id });

    Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
    await ApiAssert.ValidationErrorAsync(underForeignParent, "ParentId");
  }
}
