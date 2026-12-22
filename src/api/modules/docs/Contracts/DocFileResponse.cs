namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// A file added to a page. <c>IsImage</c> files show inline; the others
/// download. Until <c>IsReady</c>, the file waits for the antivirus and cannot
/// be opened.
/// </summary>
internal sealed record DocFileResponse(
  Guid Id,
  Guid PageId,
  string Name,
  string ContentType,
  long Size,
  bool IsImage,
  bool IsReady,
  DateTimeOffset CreatedAt);
