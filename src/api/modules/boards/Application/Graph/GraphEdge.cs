namespace Coordina.Api.Modules.Boards.Application.Graph;

internal readonly record struct GraphEdge<TNode>(
  TNode Source,
  TNode Target)
  where TNode : notnull;
