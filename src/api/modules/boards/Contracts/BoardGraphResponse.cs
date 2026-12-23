using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Boards.Contracts;

internal sealed record BoardGraphResponse(
  Guid BoardId,
  bool IsAcyclic,
  [property: EnumCodes<CardSize>] string? MaxSize,
  string? Context,
  IReadOnlyCollection<BoardGraphCardResponse> ReadyCards,
  IReadOnlyCollection<BoardGraphCardResponse> UnblockedCards,
  IReadOnlyCollection<BoardGraphCardResponse> DependencyOrder,
  IReadOnlyCollection<BoardGraphCardResponse> CriticalPath,
  IReadOnlyCollection<BoardGraphCardResponse> NextCards,
  IReadOnlyCollection<BoardGraphPlanItemResponse> PlanItems);

internal sealed record BoardCardDependencyAnalysisResponse(
  Guid CardId,
  bool IsStructurallyReady,
  bool IsUnblocked,
  bool IsOnCriticalPath,
  int DependencyDepth,
  int DependentDepth,
  int TransitiveDependentCount,
  IReadOnlyCollection<BoardGraphCardResponse> BlockingDependencies,
  IReadOnlyCollection<BoardGraphCardResponse> SuggestedDependencies,
  IReadOnlyCollection<BoardGraphCardResponse> ImpactedDependents,
  IReadOnlyCollection<BoardGraphCardResponse> DirectlyUnlockedDependents);

internal sealed record BoardGraphPlanItemResponse(
  BoardGraphCardResponse Card,
  int Score,
  bool IsActionable,
  int BlockerCount,
  [property: EnumCodes<CardSize>] string? Size,
  bool FitsMaxSize,
  bool IsAssignedToMe,
  bool IsContextMatch,
  bool IsInProgress,
  bool IsShortestAlternative,
  IReadOnlyCollection<string> Reasons);

internal sealed record BoardGraphCardResponse(
  Guid Id,
  Guid ListId,
  string Identifier,
  string Title,
  bool IsCompleted,
  int DependencyCount,
  int DependentCount,
  int DependencyDepth,
  int DependentDepth,
  int TransitiveDependentCount,
  bool IsCriticalPath);
