namespace Coordina.Api.Modules.Docs.Domain;

/// <summary>A file added to a page: an image shown in it, or any file attached to it.</summary>
internal sealed record DocFile(
  Guid Id,
  Guid ProjectId,
  Guid PageId,
  string Name,
  string ContentType,
  long Size,
  string StorageKey,
  Guid UploadedById,
  DateTimeOffset CreatedAt,
  DocFileScanStatus ScanStatus = DocFileScanStatus.Pending,
  DateTimeOffset? ScannedAt = null,
  string? Threat = null)
{
  /// <summary>Image types browsers show safely inline; anything else downloads.</summary>
  public static readonly IReadOnlySet<string> InlineImageTypes = new HashSet<string>(
    ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"],
    StringComparer.OrdinalIgnoreCase);

  public bool IsImage => InlineImageTypes.Contains(ContentType);
}
