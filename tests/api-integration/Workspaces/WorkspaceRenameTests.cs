using System.Net;
using System.Net.Http.Json;
using Coordina.Api.Integration.Tests.Support;
using Microsoft.AspNetCore.Mvc;

namespace Coordina.Api.Integration.Tests.Workspaces;

public sealed class WorkspaceRenameTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task Rename_ByOwner_TrimsTheName_AndMembersSeeIt()
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken, "Launch Team");
    var member = await Api.AddMemberAsync(owner.AccessToken, workspace.Id);

    var renamed = await Api.SendForAsync<WorkspaceResponse>(
      HttpMethod.Patch, WorkspacePath(workspace), owner.AccessToken, new { name = "  Release Team " });
    var seenByMember = await Api.SendForAsync<WorkspaceResponse>(
      HttpMethod.Get, WorkspacePath(workspace), member.AccessToken);

    Assert.Equal((workspace.Id, "Release Team", "OWNER"), (renamed.Id, renamed.Name, renamed.Role));
    Assert.Equal(renamed with { Role = "MEMBER" }, seenByMember);
  }

  [Theory]
  [InlineData("")]
  [InlineData("   ")]
  [InlineData(" A ")]
  public async Task Rename_WithAnInvalidName_ReturnsAFieldError_AndKeepsTheName(string name)
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken, "Launch Team");

    using var response = await Api.SendAsync(HttpMethod.Patch, WorkspacePath(workspace), owner.AccessToken, new { name });
    var after = await Api.SendForAsync<WorkspaceResponse>(HttpMethod.Get, WorkspacePath(workspace), owner.AccessToken);

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
    Assert.Contains("name", problem!.Errors.Keys);
    Assert.Equal("Launch Team", after.Name);
  }

  [Theory]
  [InlineData(80, true)]
  [InlineData(81, false)]
  public async Task Name_HoldsUpTo80Characters(int length, bool withinLimit)
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken, "Launch Team");

    using var created = await Api.SendAsync(
      HttpMethod.Post, "/workspaces", owner.AccessToken, new { name = new string('a', length) });
    using var renamed = await Api.SendAsync(
      HttpMethod.Patch, WorkspacePath(workspace), owner.AccessToken, new { name = new string('a', length) });

    await ApiAssert.WithinLimitAsync(created, withinLimit, "name");
    await ApiAssert.WithinLimitAsync(renamed, withinLimit, "name");
  }

  [Fact]
  public async Task Rename_ByMember_IsForbidden_AndByOutsider_NotFound()
  {
    var owner = await Api.RegisterAsync();
    var outsider = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken, "Launch Team");
    var member = await Api.AddMemberAsync(owner.AccessToken, workspace.Id);

    using var byMember = await Api.SendAsync(
      HttpMethod.Patch, WorkspacePath(workspace), member.AccessToken, new { name = "Taken Over" });
    using var byOutsider = await Api.SendAsync(
      HttpMethod.Patch, WorkspacePath(workspace), outsider.AccessToken, new { name = "Taken Over" });
    var after = await Api.SendForAsync<WorkspaceResponse>(HttpMethod.Get, WorkspacePath(workspace), owner.AccessToken);

    Assert.Equal(HttpStatusCode.Forbidden, byMember.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, byOutsider.StatusCode);
    Assert.Equal("Launch Team", after.Name);
  }

  [Fact]
  public async Task Rename_WithoutAToken_IsUnauthorized()
  {
    using var response = await Api.Http.PatchAsJsonAsync($"/workspaces/{Guid.NewGuid()}", new { name = "Launch Team" });

    Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
  }

  private static string WorkspacePath(WorkspaceResponse workspace) => $"/workspaces/{workspace.Id}";
}
