namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>
/// What a user may do with a page, each level including the ones before it.
/// <see cref="Manage"/> adds changing who has access and deleting for good; it
/// belongs to the page's author and to the owners of the workspace and project.
/// </summary>
internal enum DocPermission
{
  View,
  Edit,
  Manage
}
