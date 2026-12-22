using System.Net;
using Coordina.Api.Integration.Tests.Support;
using Coordina.Api.Modules.Docs.Application;
using Microsoft.Extensions.DependencyInjection;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>Stored bytes last as long as a page shows them, and no longer.</summary>
public sealed class DocFileLifetimeTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Theory]
  [InlineData("page")]
  [InlineData("project")]
  [InlineData("workspace")]
  public async Task DeletingWhatHoldsAFile_RemovesItsBytes(string deleted)
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Old");
    await docs.AddFileAsync(page.Id);
    var stored = StoredFiles(docs);

    await DeleteAsync(docs, page, deleted);
    await SweepAsync();

    Assert.Equal(1, stored);
    Assert.Equal(0, StoredFiles(docs));
  }

  [Fact]
  public async Task AFileOnAPage_OrJustLeftWithoutOne_IsKept()
  {
    var docs = await DocScope.CreateAsync(Api);
    var kept = await docs.CreateAsync("Kept");
    var trashed = await docs.CreateAsync("Trashed");
    var deleted = await docs.CreateAsync("Deleted");
    await docs.AddFileAsync(kept.Id);
    await docs.AddFileAsync(trashed.Id);
    await docs.AddFileAsync(deleted.Id);
    using var trash = await docs.SendAsync(HttpMethod.Delete, $"/{trashed.Id}");
    await DeleteAsync(docs, deleted, "page");

    await SweepAsync(TimeSpan.Zero);
    var rightAway = StoredFiles(docs);
    await SweepAsync();

    Assert.Equal(3, rightAway);
    Assert.Equal(2, StoredFiles(docs));
  }

  [Fact]
  public async Task ADuplicatedPage_KeepsItsImagesAndCoverWhenTheOriginalIsDeleted()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    var image = await docs.AddFileAsync(page.Id);
    var cover = await docs.AddFileAsync(page.Id, "cover.png");
    var removed = await docs.AddFileAsync(page.Id, "removed.png");
    using var saved = await docs.SaveAsync(page.Id, new { type = "image", attrs = new { fileId = image.Id, name = "mockup.png" } });
    await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{cover.Id}" });

    var copy = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{page.Id}/duplicate");
    var copiedImageId = (await docs.GetAsync(copy.Id)).Content!.Value
      .GetProperty("content")[0].GetProperty("attrs").GetProperty("fileId").GetString();
    var storedAfterCopy = StoredFiles(docs);
    await DeleteAsync(docs, page, "page");
    await SweepAsync();
    using var copiedImage = await docs.SendAsync(HttpMethod.Get, $"/{copy.Id}/files/{copiedImageId}");
    using var copiedCover = await docs.SendAsync(HttpMethod.Get, $"/{copy.Id}/files/{copy.Cover!["file:".Length..]}");
    using var notShown = await docs.SendAsync(HttpMethod.Get, $"/{copy.Id}/files/{removed.Id}");

    Assert.NotEqual(image.Id, copiedImageId);
    Assert.Equal(DocScope.Png, await copiedImage.Content.ReadAsByteArrayAsync());
    Assert.Equal(HttpStatusCode.OK, copiedCover.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, notShown.StatusCode);
    Assert.Equal(3, storedAfterCopy);
    Assert.Equal(2, StoredFiles(docs));
  }

  [Fact]
  public async Task AnImageTakenOutOfItsPage_IsKeptAWeekThenRemoved()
  {
    var docs = await DocScope.CreateAsync(Api);
    var page = await docs.CreateAsync("Spec");
    var shown = await docs.AddFileAsync(page.Id);
    var cover = await docs.AddFileAsync(page.Id);
    var takenOut = await docs.AddFileAsync(page.Id);
    await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Patch, $"/{page.Id}", new { cover = $"file:{cover.Id}" });
    using var both = await docs.SaveAsync(page.Id, 1, [Image(shown), Image(takenOut)]);
    using var one = await docs.SaveAsync(page.Id, 2, [Image(shown)]);

    await SweepAsync(TimeSpan.FromDays(6));
    var afterSixDays = StoredFiles(docs);
    await SweepAsync(TimeSpan.FromDays(8));
    using var gone = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{takenOut.Id}");
    using var stillShown = await docs.SendAsync(HttpMethod.Get, $"/{page.Id}/files/{shown.Id}");

    Assert.Equal(3, afterSixDays);
    Assert.Equal(2, StoredFiles(docs));
    Assert.Equal(HttpStatusCode.NotFound, gone.StatusCode);
    Assert.Equal(HttpStatusCode.OK, stillShown.StatusCode);
  }

  private static object Image(DocFileResponse file) =>
    new { type = "image", attrs = new { fileId = file.Id, name = file.Name } };

  private async Task DeleteAsync(DocScope docs, DocPageSummaryResponse page, string deleted)
  {
    var workspace = $"/workspaces/{docs.Workspace.Id}";
    string[] paths = deleted switch
    {
      "page" => [$"{docs.DocsPath}/{page.Id}", $"{docs.DocsPath}/{page.Id}/permanent"],
      "project" => [$"{workspace}/projects/{docs.Project.Id}/permanent"],
      _ => [workspace]
    };

    foreach (var path in paths)
    {
      using var response = await Api.SendAsync(HttpMethod.Delete, path, docs.Owner.AccessToken);
      Assert.True(response.IsSuccessStatusCode, $"{path}: {(int)response.StatusCode}");
    }
  }

  private int StoredFiles(DocScope docs)
  {
    var folder = Path.Combine(Factory.StoragePath, "docs", Guid.Parse(docs.Project.Id).ToString("N"));
    return Directory.Exists(folder) ? Directory.GetFiles(folder).Length : 0;
  }

  /// <summary>Sweeps as the server would some time from now, two hours by default.</summary>
  private async Task SweepAsync(TimeSpan? later = null)
  {
    await using var scope = Factory.Services.CreateAsyncScope();
    var sweeper = ActivatorUtilities.CreateInstance<DocFileSweeper>(
      scope.ServiceProvider,
      new LaterClock(later ?? TimeSpan.FromHours(2)));

    foreach (var file in await sweeper.ListAsync(CancellationToken.None))
    {
      await sweeper.RemoveAsync(file, CancellationToken.None);
    }
  }
}
