using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// What one user may do with each page of a project. On its own, a page gives
/// its author <see cref="DocPermission.Manage"/>, an invited person their
/// grant, and everyone else its general access. A page is never more open than
/// the pages above it, so the user's permission is the lowest along its path.
/// Owners of the workspace or project may do everything everywhere.
/// </summary>
internal sealed class DocPermissions(
  DocTree tree,
  IReadOnlyDictionary<Guid, DocPermission> grants,
  Guid userId,
  bool isOwner)
{
  private readonly Dictionary<Guid, DocPermission?> _known = [];

  /// <summary>The user's permission on a page, or null when they may not even see it.</summary>
  public DocPermission? Of(Guid pageId)
  {
    if (isOwner)
    {
      return DocPermission.Manage;
    }

    if (_known.TryGetValue(pageId, out var known))
    {
      return known;
    }

    var page = tree.Find(pageId);
    var permission = page is null ? null : Lowest(OnItsOwn(page), page.ParentId is { } parent ? Of(parent) : DocPermission.Manage);
    _known[pageId] = permission;
    return permission;
  }

  public bool CanView(Guid pageId) => Of(pageId) is not null;

  public bool Allows(Guid pageId, DocPermission needed) => Of(pageId) >= needed;

  private DocPermission? OnItsOwn(DocPage page)
  {
    if (page.CreatedById == userId)
    {
      return DocPermission.Manage;
    }

    var general = page.Access switch
    {
      DocPageAccess.ProjectEdit => DocPermission.Edit,
      DocPageAccess.ProjectView => DocPermission.View,
      _ => (DocPermission?)null
    };

    return grants.TryGetValue(page.Id, out var granted) && (general is null || granted > general)
      ? granted
      : general;
  }

  private static DocPermission? Lowest(DocPermission? first, DocPermission? second) =>
    first is null || second is null ? null : (DocPermission)Math.Min((int)first, (int)second);
}
