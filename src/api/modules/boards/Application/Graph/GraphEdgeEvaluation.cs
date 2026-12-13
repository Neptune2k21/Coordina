namespace Coordina.Api.Modules.Boards.Application.Graph;

internal sealed record GraphEdgeEvaluation(GraphEdgeStatus Status)
{
  public bool CanAdd => Status == GraphEdgeStatus.Allowed;
}

internal enum GraphEdgeStatus
{
  Allowed,
  MissingSource,
  MissingTarget,
  SelfReference,
  Duplicate,
  Cycle,
  InvalidArgument = 100
}
