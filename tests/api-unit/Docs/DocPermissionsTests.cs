using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocPermissionsTests
{
  private static readonly Guid Author = Guid.NewGuid();
  private static readonly Guid Reader = Guid.NewGuid();
  private static readonly DateTimeOffset Now = new(2027, 2, 19, 9, 0, 0, TimeSpan.Zero);

  [Fact]
  public void GeneralAccess_SetsWhatTheRestOfTheProjectMayDo()
  {
    var editable = Page(DocPageAccess.ProjectEdit);
    var readable = Page(DocPageAccess.ProjectView);
    var hidden = Page(DocPageAccess.InvitedOnly);
    DocPage[] pages = [editable, readable, hidden];

    Assert.Equal(DocPermission.Edit, For(Reader, pages).Of(editable.Id));
    Assert.Equal(DocPermission.View, For(Reader, pages).Of(readable.Id));
    Assert.Null(For(Reader, pages).Of(hidden.Id));
    Assert.All(pages, page => Assert.Equal(DocPermission.Manage, For(Author, pages).Of(page.Id)));
  }

  [Fact]
  public void AGrant_OnlyEverRaisesThePermission()
  {
    var open = Page(DocPageAccess.ProjectEdit);
    var closed = Page(DocPageAccess.InvitedOnly);
    var grants = new Dictionary<Guid, DocPermission> { [open.Id] = DocPermission.View, [closed.Id] = DocPermission.View };

    var permissions = For(Reader, [open, closed], grants);

    Assert.Equal(DocPermission.Edit, permissions.Of(open.Id));
    Assert.Equal(DocPermission.View, permissions.Of(closed.Id));
  }

  [Fact]
  public void ASubpage_IsNeverMoreOpenThanThePagesAboveIt()
  {
    var top = Page(DocPageAccess.ProjectView);
    var middle = Page(DocPageAccess.ProjectEdit, top.Id);
    var hidden = Page(DocPageAccess.InvitedOnly, middle.Id);
    var below = Page(DocPageAccess.ProjectEdit, hidden.Id);

    var permissions = For(Reader, [top, middle, hidden, below]);

    Assert.Equal(DocPermission.View, permissions.Of(middle.Id));
    Assert.Null(permissions.Of(below.Id));
  }

  [Fact]
  public void Owners_MayDoEverythingEverywhere()
  {
    var hidden = Page(DocPageAccess.InvitedOnly);
    var below = Page(DocPageAccess.InvitedOnly, hidden.Id);

    var permissions = new DocPermissions(new DocTree([hidden, below]), new Dictionary<Guid, DocPermission>(), Reader, isOwner: true);

    Assert.Equal(DocPermission.Manage, permissions.Of(below.Id));
  }

  private static DocPermissions For(Guid userId, DocPage[] pages, Dictionary<Guid, DocPermission>? grants = null) =>
    new(new DocTree(pages), grants ?? [], userId, isOwner: false);

  private static DocPage Page(DocPageAccess access, Guid? parentId = null) =>
    new(Guid.NewGuid(), Guid.Empty, parentId, DocPageKind.Page, "Page", null, null, DocPageWidth.Readable, access, 0, 1, Author, Now, Author, Now, null, null);
}
