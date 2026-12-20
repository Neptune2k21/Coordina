namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// Puts a page under <c>ParentId</c> (the top level when absent) at
/// <c>Position</c> among its siblings (last when absent). Its subpages move
/// with it.
/// </summary>
internal sealed record MoveDocPageRequest(
  Guid? ParentId = null,
  int? Position = null);
