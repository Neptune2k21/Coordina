using Coordina.Api.Modules.Boards.Domain;

namespace Coordina.Api.Modules.Boards.Infrastructure;

internal sealed class BoardPlanningPreferenceEntity
{
  public Guid BoardId { get; set; }
  public Guid UserId { get; set; }
  public CardSize? MaxSize { get; set; }
  public string? Context { get; set; }
  public bool PreferAssigned { get; set; }
  public bool IncludeUnassigned { get; set; }
  public DateTimeOffset UpdatedAt { get; set; }
}
