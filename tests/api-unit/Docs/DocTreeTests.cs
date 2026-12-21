using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocTreeTests
{
  private static readonly Guid ProjectId = Guid.NewGuid();
  private static readonly DateTimeOffset Now = new(2027, 2, 19, 9, 0, 0, TimeSpan.Zero);

  [Fact]
  public void Place_WithinTheSameParent_RenumbersOnlyWhatMoved()
  {
    var (first, second, third) = (Page(0), Page(1), Page(2));
    var tree = new DocTree([first, second, third]);

    var placements = tree.Place(third.Id, null, 0);

    Assert.Equal(
      [new DocPlacement(third.Id, null, 0), new DocPlacement(first.Id, null, 1), new DocPlacement(second.Id, null, 2)],
      placements);
  }

  [Fact]
  public void Place_UnderAnotherParent_ClosesTheGapItLeaves()
  {
    var folder = Page(0);
    var (moving, staying) = (Page(1), Page(2));
    var child = Page(0, folder.Id);
    var tree = new DocTree([folder, moving, staying, child]);

    var placements = tree.Place(moving.Id, folder.Id, null);

    Assert.Equal(
      [new DocPlacement(staying.Id, null, 1), new DocPlacement(moving.Id, folder.Id, 1)],
      placements);
  }

  [Fact]
  public void MakeRoom_ShiftsTheSiblingsFromThePositionOn()
  {
    var (first, second) = (Page(0), Page(1));
    var tree = new DocTree([first, second]);

    var (position, shifts) = tree.MakeRoom(null, 1, count: 2);
    var (last, none) = tree.MakeRoom(null, 99);

    Assert.Equal(1, position);
    Assert.Equal([new DocPlacement(second.Id, null, 3)], shifts);
    Assert.Equal(2, last);
    Assert.Empty(none);
  }

  [Fact]
  public void DepthAndHeight_CountLevelsAndIgnoreTrashedPages()
  {
    var top = Page(0);
    var middle = Page(0, top.Id);
    var bottom = Page(0, middle.Id);
    var trashed = Page(1, middle.Id) with { TrashedAt = Now, TrashedWithId = Guid.NewGuid() };
    var deeper = Page(0, trashed.Id) with { TrashedAt = Now, TrashedWithId = trashed.TrashedWithId };
    var tree = new DocTree([top, middle, bottom, trashed, deeper]);

    Assert.Equal(3, tree.Depth(bottom.Id));
    Assert.Equal(0, tree.Depth(null));
    Assert.Equal(3, tree.Height(top.Id));
    Assert.Equal([top.Id, middle.Id, bottom.Id], tree.LiveSubtree(top.Id).Select(page => page.Id));
  }

  [Fact]
  public void TrashedWith_FollowsOnlyWhatOneTrashingTook()
  {
    var root = Page(0);
    var takenAlong = Page(0, root.Id);
    var trashedBefore = Page(1, root.Id);
    var tree = new DocTree([
      root with { TrashedAt = Now, TrashedWithId = root.Id },
      takenAlong with { TrashedAt = Now, TrashedWithId = root.Id },
      trashedBefore with { TrashedAt = Now.AddDays(-1), TrashedWithId = trashedBefore.Id }
    ]);

    Assert.Equal([root.Id, takenAlong.Id], tree.TrashedWith(root.Id).Select(page => page.Id));
    Assert.Equal(2, tree.TrashedHeight(root.Id));
    Assert.Equal([root.Id, trashedBefore.Id], tree.TrashRoots().Select(page => page.Id));
  }

  private static DocPage Page(int position, Guid? parentId = null) =>
    new(
      Guid.NewGuid(),
      ProjectId,
      parentId,
      DocPageKind.Page,
      $"Page {position}",
      null,
      null,
      DocPageWidth.Readable,
      DocPageAccess.ProjectEdit,
      position,
      1,
      Guid.Empty,
      Now,
      Guid.Empty,
      Now,
      null,
      null);
}
