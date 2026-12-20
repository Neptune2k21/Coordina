using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>Every length and depth a page accepts, at its limit and one past it.</summary>
public sealed class DocLimitsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Theory]
  [InlineData(200, true)]
  [InlineData(201, false)]
  public async Task Title_HoldsUpTo200Characters(int length, bool withinLimit)
  {
    var docs = await DocScope.CreateAsync(Api);

    using var response = await docs.SendAsync(HttpMethod.Post, "", new { title = new string('a', length) });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Title");
  }

  [Theory]
  [InlineData(64, true)]
  [InlineData(65, false)]
  public async Task Icon_HoldsUpTo64Characters(int length, bool withinLimit)
  {
    var docs = await DocScope.CreateAsync(Api);

    using var response = await docs.SendAsync(HttpMethod.Post, "", new { title = "Page", icon = "ph:" + new string('i', length - 3) });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Icon");
  }

  [Theory]
  [InlineData("ph:rocket-launch", true)]
  [InlineData("ph:number-2", true)]
  [InlineData("🚀", false)]
  [InlineData("rocket", false)]
  [InlineData("lucide:rocket", false)]
  [InlineData("ph:Rocket", false)]
  [InlineData("ph:rocket--launch", false)]
  [InlineData("ph:", false)]
  public async Task Icon_IsAPhosphorIconId(string icon, bool accepted)
  {
    var docs = await DocScope.CreateAsync(Api);

    using var response = await docs.SendAsync(HttpMethod.Post, "", new { title = "Page", icon });

    await ApiAssert.WithinLimitAsync(response, accepted, "Icon");
  }

  [Fact]
  public async Task Pages_NestTenLevelsDeep()
  {
    var docs = await DocScope.CreateAsync(Api);
    string? parentId = null;
    string? topId = null;

    for (var level = 1; level <= 10; level++)
    {
      parentId = (await docs.CreateAsync($"Level {level}", parentId)).Id;
      topId ??= parentId;
    }

    using var eleventh = await docs.SendAsync(HttpMethod.Post, "", new { title = "Level 11", parentId });
    var sibling = await docs.CreateAsync("Sibling");
    using var moveUnder = await docs.SendAsync(HttpMethod.Post, $"/{topId}/move", new { parentId = sibling.Id });

    await ApiAssert.ValidationErrorAsync(eleventh, "ParentId");
    await ApiAssert.ValidationErrorAsync(moveUnder, "ParentId");
  }

  [Theory]
  [InlineData(1_990_000, true)]
  [InlineData(2_000_001, false)]
  public async Task Content_HoldsUpToTwoMegabytes(int textLength, bool withinLimit)
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Long");
    var document = new
    {
      type = "doc",
      content = new[] { new { type = "paragraph", content = new[] { new { type = "text", text = new string('x', textLength) } } } }
    };

    using var response = await docs.SendAsync(
      HttpMethod.Put,
      $"/{page.Id}/content",
      new { content = document, schemaVersion = 1, baseRevision = 1 });

    await ApiAssert.WithinLimitAsync(response, withinLimit, "Content");
  }
}
