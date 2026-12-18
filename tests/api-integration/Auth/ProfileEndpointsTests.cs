using System.Net;
using System.Net.Http.Json;
using Coordina.Api.Integration.Tests.Support;
using Microsoft.AspNetCore.Mvc;

namespace Coordina.Api.Integration.Tests.Auth;

public sealed class ProfileEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task UpdateName_TrimsIt_AndTheCurrentTokenSeesItAtOnce()
  {
    var user = await Api.RegisterAsync("Ada");

    var updated = await Api.SendForAsync<CurrentUserResponse>(
      HttpMethod.Patch, "/auth/me", user.AccessToken, new { name = "  Ada Lovelace " });
    var me = await Api.SendForAsync<CurrentUserResponse>(HttpMethod.Get, "/auth/me", user.AccessToken);

    Assert.Equal(user.User with { Name = "Ada Lovelace" }, updated);
    Assert.Equal(updated, me);
  }

  [Fact]
  public async Task UpdateName_ShowsInTheWorkspaceMembers()
  {
    var owner = await Api.RegisterAsync("Ada");
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);

    await Api.SendForAsync<CurrentUserResponse>(
      HttpMethod.Patch, "/auth/me", owner.AccessToken, new { name = "Countess Lovelace" });
    var members = await Api.SendForAsync<WorkspaceMemberResponse[]>(
      HttpMethod.Get, $"/workspaces/{workspace.Id}/members", owner.AccessToken);

    Assert.Equal("Countess Lovelace", Assert.Single(members).Name);
  }

  [Theory]
  [InlineData("")]
  [InlineData("   ")]
  [InlineData(" A ")]
  public async Task UpdateName_TooShort_ReturnsAFieldError_AndKeepsTheName(string name)
  {
    var user = await Api.RegisterAsync("Ada");

    using var response = await Api.SendAsync(HttpMethod.Patch, "/auth/me", user.AccessToken, new { name });
    var me = await Api.SendForAsync<CurrentUserResponse>(HttpMethod.Get, "/auth/me", user.AccessToken);

    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>();
    Assert.Contains("Name", problem!.Errors.Keys);
    Assert.Equal("Ada", me.Name);
  }

  [Fact]
  public async Task UpdateName_OfTwoCharacters_IsAccepted()
  {
    var user = await Api.RegisterAsync("Ada");

    var updated = await Api.SendForAsync<CurrentUserResponse>(
      HttpMethod.Patch, "/auth/me", user.AccessToken, new { name = " Al " });

    Assert.Equal("Al", updated.Name);
  }

  [Fact]
  public async Task UpdateName_WithoutAToken_IsUnauthorized()
  {
    using var response = await Api.Http.PatchAsJsonAsync("/auth/me", new { name = "Ada" });

    Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
  }
}
