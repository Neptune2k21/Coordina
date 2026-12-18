using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Projects;

/// <summary>Every length a project accepts, at its limit and one past it, on create and on update.</summary>
public sealed class ProjectLimitsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Theory]
  [InlineData("name", "Name", 1, false)]
  [InlineData("name", "Name", 2, true)]
  [InlineData("name", "Name", 100, true)]
  [InlineData("name", "Name", 101, false)]
  [InlineData("description", "Description", 500, true)]
  [InlineData("description", "Description", 501, false)]
  [InlineData("key", "Key", 12, true)]
  [InlineData("key", "Key", 13, false)]
  [InlineData("icon", "Icon", 16, true)]
  [InlineData("icon", "Icon", 17, false)]
  [InlineData("color", "Color", 32, true)]
  [InlineData("color", "Color", 33, false)]
  public async Task Project_KeepsEachFieldWithinItsLimit(string property, string field, int length, bool withinLimit)
  {
    var owner = await Api.RegisterAsync();
    var workspace = await Api.CreateWorkspaceAsync(owner.AccessToken);
    var existing = await Api.CreateProjectAsync(owner.AccessToken, workspace.Id, "Existing");
    var value = new string('a', length);
    var input = new Dictionary<string, object> { [property] = value };

    using var created = await Api.SendAsync(
      HttpMethod.Post,
      $"/workspaces/{workspace.Id}/projects",
      owner.AccessToken,
      property == "name" ? input : new Dictionary<string, object>(input) { ["name"] = "Project" });
    using var updated = await Api.SendAsync(
      HttpMethod.Patch,
      $"/workspaces/{workspace.Id}/projects/{existing.Id}",
      owner.AccessToken,
      input);

    await ApiAssert.WithinLimitAsync(created, withinLimit, field);
    await ApiAssert.WithinLimitAsync(updated, withinLimit, field);
  }
}
