using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocFileEntity
{
  public Guid Id { get; set; }
  public Guid ProjectId { get; set; }

  /// <summary>Null while the file is on no page: still uploading, or left by a deleted page.</summary>
  public Guid? PageId { get; set; }

  public required string Name { get; set; }
  public required string ContentType { get; set; }
  public long Size { get; set; }
  public required string StorageKey { get; set; }
  public Guid UploadedById { get; set; }
  public DateTimeOffset CreatedAt { get; set; }

  public DocFileScanStatus ScanStatus { get; set; }

  /// <summary>When the antivirus last looked at the file; null when it never did.</summary>
  public DateTimeOffset? ScannedAt { get; set; }

  /// <summary>The virus found, as the antivirus names it.</summary>
  public string? Threat { get; set; }

  /// <summary>Since when its page no longer shows the file; null while it does.</summary>
  public DateTimeOffset? UnusedSince { get; set; }

  public DocPageEntity? Page { get; set; }
}
