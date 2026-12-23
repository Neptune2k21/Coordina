using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Projects;

/// <summary>The key that starts the identifiers of a project's cards.</summary>
public sealed class ProjectKeyTests(ApiTestApplicationFactory factory) : ApiTest(factory)
{
  [Fact]
  public async Task AProject_GetsAKeyFromItsName_ThatNoOtherHas()
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);
    var other = await Api.CreateWorkspaceAsync(owner.AccessToken);

    var first = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Website");
    var second = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Webinars");
    var elsewhere = await Api.CreateProjectAsync(owner.AccessToken, other.Id, "Website");

    Assert.Equal(["WEB", "WEB2", "WEB"], [first.Key, second.Key, elsewhere.Key]);
  }

  [Fact]
  public async Task ProjectsCreatedTogether_GetDistinctKeys()
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);

    var projects = await Task.WhenAll(Enumerable.Range(0, 8)
      .Select(_ => Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Website")));

    Assert.Equal(8, projects.Select(project => project.Key).Distinct().Count());
  }

  [Fact]
  public async Task AKeyAlreadyTaken_IsRefused_WhenCreatingAndWhenChanging()
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);
    await Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Website");
    var other = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Mobile");
    var projects = $"/workspaces/{workspace.Id}/projects";

    using var created = await Api.SendAsync(HttpMethod.Post, projects, owner.AccessToken, new { name = "Web", key = "web" });
    using var changed = await Api.SendAsync(HttpMethod.Patch, $"{projects}/{other.Id}", owner.AccessToken, new { key = "web" });
    using var kept = await Api.SendAsync(HttpMethod.Patch, $"{projects}/{other.Id}", owner.AccessToken, new { key = other.Key });

    Assert.Equal(HttpStatusCode.BadRequest, created.StatusCode);
    Assert.Equal(HttpStatusCode.BadRequest, changed.StatusCode);
    Assert.Equal(HttpStatusCode.OK, kept.StatusCode);
  }
}
