namespace Coordina.Api.Modules.Boards.Application.Graph;

internal sealed record GraphNodeAnalysis<TNode>(
  TNode Node,
  int DependencyCount,
  int DependentCount,
  int DependencyDepth,
  int DependentDepth,
  int TransitiveDependentCount)
  where TNode : notnull;
