using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Modules.Projects.Application;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>A project's pages as one user may use them.</summary>
internal sealed record DocContext(DocTree Tree, DocPermissions Permissions, ProjectAccess Access)
{
  public const string ReadOnlyMessage = "You can read this page but not change it.";

  /// <summary>
  /// The page when the user has <paramref name="needed"/> on it: not found
  /// when they may not see it, forbidden when they may see but not do this.
  /// </summary>
  public Result<DocPage> Require(Guid pageId, DocPermission needed, string? refusal = null) =>
    Tree.Find(pageId) is not { } page || !Permissions.CanView(pageId)
      ? Error.NotFound()
      : Permissions.Allows(pageId, needed)
        ? Result.Success(page)
        : Error.Forbidden(refusal ?? ReadOnlyMessage);

  /// <summary>Why the user cannot add pages under a parent (the top level when null), if they cannot.</summary>
  public Error? ParentRefusal(Guid? parentId) =>
    parentId is not { } id ? null
    : Tree.Find(id) is not { IsTrashed: false } || !Permissions.CanView(id) ? Error.Validation("ParentId", "Parent page not found.")
    : Permissions.Allows(id, DocPermission.Edit) ? null
    : Error.Forbidden("You can read the parent page but not add pages to it.");

  /// <summary>
  /// Turns a position among the siblings the user sees into one among all
  /// live siblings, so pages hidden from them keep their place.
  /// </summary>
  public int? PositionAmongAll(Guid? parentId, Guid? movingId, int? visiblePosition)
  {
    if (visiblePosition is not { } wanted)
    {
      return null;
    }

    var others = Tree.LiveChildren(parentId).Where(page => page.Id != movingId).ToList();
    var visible = others.Where(page => Permissions.CanView(page.Id)).ToList();

    return wanted < visible.Count ? others.IndexOf(visible[wanted]) : null;
  }
}
