namespace Coordina.Api.Modules.Boards.Infrastructure;

internal sealed class BoardCardCommentEntity
{
  public Guid Id { get; set; }
  public Guid CardId { get; set; }
  public Guid UserId { get; set; }
  public required string Body { get; set; }
  public DateTimeOffset CreatedAt { get; set; }
  public DateTimeOffset? EditedAt { get; set; }

  public BoardCardEntity? Card { get; set; }
}
