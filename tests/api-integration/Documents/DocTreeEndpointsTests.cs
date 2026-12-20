using System.Net;
using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Documents;

public sealed class DocTreeEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  [Fact]
  public async Task Move_ReordersSiblingsAndChangesParents()
  {
    var docs = await DocScope.CreateAsync(Api);
    var alpha = await docs.CreateAsync("A");
    await docs.CreateAsync("B");
    var charlie = await docs.CreateAsync("C");
    var folder = await docs.CreateAsync("Folder", kind: "FOLDER");

    await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{charlie.Id}/move", new { position = 0 });
    var moved = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{alpha.Id}/move", new { parentId = folder.Id });

    Assert.Equal(folder.Id, moved.ParentId);
    Assert.Equal(["C", "B", "Folder"], await docs.TitlesUnderAsync());
    Assert.Equal(["A"], await docs.TitlesUnderAsync(folder.Id));
    Assert.Equal([0, 1, 2], (await docs.TreeAsync()).Pages.Where(page => page.ParentId is null).Select(page => page.Position));
  }

  [Fact]
  public async Task ConcurrentChanges_KeepPositionsWithoutGapsOrRepeats()
  {
    var docs = await DocScope.CreateAsync(Api);
    var first = await docs.CreateAsync("First");

    await Task.WhenAll(Enumerable.Range(0, 12).Select(index => index % 3 == 0
      ? docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{first.Id}/move", new { position = index % 5 })
      : docs.CreateAsync($"Page {index}", position: 0)));
    var positions = (await docs.TreeAsync()).Pages.Select(page => page.Position).Order();

    Assert.Equal(Enumerable.Range(0, 9), positions);
  }

  [Fact]
  public async Task Move_RefusesAPlaceInsideItself()
  {
    var docs = await DocScope.CreateAsync(Api);
    var parent = await docs.CreateAsync("Parent");
    var child = await docs.CreateAsync("Child", parent.Id);

    using var intoChild = await docs.SendAsync(HttpMethod.Post, $"/{parent.Id}/move", new { parentId = child.Id });
    using var intoSelf = await docs.SendAsync(HttpMethod.Post, $"/{parent.Id}/move", new { parentId = parent.Id });

    await ApiAssert.ValidationErrorAsync(intoChild, "ParentId");
    await ApiAssert.ValidationErrorAsync(intoSelf, "ParentId");
  }

  [Fact]
  public async Task Duplicate_CopiesThePageItsSubpagesAndDocumentsRightAfterIt()
  {
    var docs = await DocScope.CreateAsync(Api);
    var spec = await docs.CreateAsync("Spec");
    var detail = await docs.CreateAsync("Detail", spec.Id);
    await docs.CreateAsync("Later");
    await docs.SendForAsync<DocContentSavedResponse>(
      HttpMethod.Put,
      $"/{detail.Id}/content",
      new { content = new { type = "doc", content = new[] { new { type = "horizontalRule" } } }, schemaVersion = 1, baseRevision = 1 });

    var copy = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{spec.Id}/duplicate");
    var tree = await docs.TreeAsync();
    var copiedDetail = tree.Pages.Single(page => page.ParentId == copy.Id);

    Assert.Equal(["Spec", "Spec (copy)", "Later"], await docs.TitlesUnderAsync());
    Assert.Equal("Detail", copiedDetail.Title);
    Assert.NotEqual(detail.Id, copiedDetail.Id);
    Assert.Equal(
      "horizontalRule",
      (await docs.GetAsync(copiedDetail.Id)).Content!.Value.GetProperty("content")[0].GetProperty("type").GetString());
  }

  [Fact]
  public async Task Trash_TakesSubpagesAlongAndRestoreBringsThemBack()
  {
    var docs = await DocScope.CreateAsync(Api);
    await docs.CreateAsync("Keep");
    var old = await docs.CreateAsync("Old");
    await docs.CreateAsync("Old child", old.Id);

    using var trashed = await docs.SendAsync(HttpMethod.Delete, $"/{old.Id}");
    var tree = await docs.TreeAsync();
    var trash = await docs.TrashAsync();
    using var edit = await docs.SendAsync(HttpMethod.Patch, $"/{old.Id}", new { title = "Edited" });
    await docs.CreateAsync("Newer");
    var restored = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{old.Id}/restore");

    Assert.Equal(HttpStatusCode.NoContent, trashed.StatusCode);
    Assert.Equal(["Keep"], tree.Pages.Select(page => page.Title));
    Assert.Equal(["Old"], trash.Select(page => page.Title));
    Assert.NotNull(trash[0].TrashedAt);
    Assert.Equal(HttpStatusCode.Conflict, edit.StatusCode);
    Assert.Null(restored.TrashedAt);
    Assert.Equal(["Keep", "Newer", "Old"], await docs.TitlesUnderAsync());
    Assert.Equal(["Old child"], await docs.TitlesUnderAsync(old.Id));
    Assert.Empty(await docs.TrashAsync());
  }

  [Fact]
  public async Task Restore_ASubpageWhoseParentIsGone_PutsItAtTheTopLevel()
  {
    var docs = await DocScope.CreateAsync(Api);
    var (_, child) = await TrashChildThenParentAsync(docs);

    var trash = await docs.TrashAsync();
    var restored = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{child.Id}/restore");

    Assert.Equal(["Parent", "Child"], trash.Select(page => page.Title));
    Assert.Null(restored.ParentId);
    Assert.Equal(["Child"], await docs.TitlesUnderAsync());
  }

  [Fact]
  public async Task Restore_RefusesAPageTakenAlongByItsParent()
  {
    var docs = await DocScope.CreateAsync(Api);
    var parent = await docs.CreateAsync("Parent");
    var child = await docs.CreateAsync("Child", parent.Id);
    using var trashed = await docs.SendAsync(HttpMethod.Delete, $"/{parent.Id}");

    using var restoreChild = await docs.SendAsync(HttpMethod.Post, $"/{child.Id}/restore");
    using var restoreLive = await docs.SendAsync(HttpMethod.Post, $"/{Guid.NewGuid()}/restore");

    Assert.Equal(HttpStatusCode.Conflict, restoreChild.StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, restoreLive.StatusCode);
  }

  [Fact]
  public async Task Delete_OnlyFromTheTrashAndByTheAuthorOrAnOwner()
  {
    var docs = await DocScope.CreateAsync(Api);
    var member = await Api.AddMemberAsync(docs.Owner.AccessToken, docs.Workspace.Id);
    var mine = await docs.CreateAsync("Owner's");
    var theirs = (await docs.SendForAsync<DocPageResponse>(HttpMethod.Post, "", new { title = "Member's" }, member.AccessToken)).Page;

    using var live = await docs.SendAsync(HttpMethod.Delete, $"/{mine.Id}/permanent");
    using var trashMine = await docs.SendAsync(HttpMethod.Delete, $"/{mine.Id}");
    using var trashTheirs = await docs.SendAsync(HttpMethod.Delete, $"/{theirs.Id}");
    using var byMember = await docs.SendAsync(HttpMethod.Delete, $"/{mine.Id}/permanent", token: member.AccessToken);
    using var byAuthor = await docs.SendAsync(HttpMethod.Delete, $"/{theirs.Id}/permanent", token: member.AccessToken);
    using var byOwner = await docs.SendAsync(HttpMethod.Delete, $"/{mine.Id}/permanent");

    Assert.Equal(HttpStatusCode.Conflict, live.StatusCode);
    Assert.Equal(HttpStatusCode.Forbidden, byMember.StatusCode);
    Assert.Equal(HttpStatusCode.NoContent, byAuthor.StatusCode);
    Assert.Equal(HttpStatusCode.NoContent, byOwner.StatusCode);
    Assert.Empty(await docs.TrashAsync());
  }

  [Fact]
  public async Task Delete_KeepsASubpageTrashedOnItsOwnRestorable()
  {
    var docs = await DocScope.CreateAsync(Api);
    var (parent, child) = await TrashChildThenParentAsync(docs);

    using var deleted = await docs.SendAsync(HttpMethod.Delete, $"/{parent.Id}/permanent");
    var restored = await docs.SendForAsync<DocPageSummaryResponse>(HttpMethod.Post, $"/{child.Id}/restore");

    Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
    Assert.Null(restored.ParentId);
    Assert.Equal(["Child"], await docs.TitlesUnderAsync());
  }

  /// <summary>A parent and its child, each put in the trash on its own, the child first.</summary>
  private static async Task<(DocPageSummaryResponse Parent, DocPageSummaryResponse Child)> TrashChildThenParentAsync(DocScope docs)
  {
    var parent = await docs.CreateAsync("Parent");
    var child = await docs.CreateAsync("Child", parent.Id);
    (await docs.SendAsync(HttpMethod.Delete, $"/{child.Id}")).Dispose();
    (await docs.SendAsync(HttpMethod.Delete, $"/{parent.Id}")).Dispose();

    return (parent, child);
  }
}
