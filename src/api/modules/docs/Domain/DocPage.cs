namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>
/// A node of a project's documents tree. <see cref="Position"/> orders it among
/// the live children of its parent; <see cref="Revision"/> counts the saves of
/// its document, so a save made from an older copy is refused. A trashed page
/// keeps the id of the page whose trashing took it (<see cref="TrashedWithId"/>),
/// so restoring that page brings back exactly what went with it.
/// </summary>
internal sealed record DocPage(
  Guid Id,
  Guid ProjectId,
  Guid? ParentId,
  DocPageKind Kind,
  string Title,
  string? Icon,
  string? Cover,
  DocPageWidth Width,
  DocPageAccess Access,
  int Position,
  int Revision,
  Guid CreatedById,
  DateTimeOffset CreatedAt,
  Guid UpdatedById,
  DateTimeOffset UpdatedAt,
  DateTimeOffset? TrashedAt,
  Guid? TrashedWithId)
{
  public bool IsTrashed => TrashedAt is not null;
}
