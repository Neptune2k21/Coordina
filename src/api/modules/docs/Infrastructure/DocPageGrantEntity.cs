using Coordina.Api.Modules.Docs.Domain;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageGrantEntity
{
  public Guid PageId { get; set; }
  public Guid UserId { get; set; }
  public DocPermission Permission { get; set; }
  public DateTimeOffset CreatedAt { get; set; }

  public DocPageEntity? Page { get; set; }
}
