namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageFavouriteEntity
{
  public Guid UserId { get; set; }
  public Guid PageId { get; set; }
  public DateTimeOffset CreatedAt { get; set; }

  public DocPageEntity? Page { get; set; }
}
