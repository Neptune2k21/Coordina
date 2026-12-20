namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>The revision to send with the next save.</summary>
internal sealed record DocContentSavedResponse(
  int Revision,
  Guid UpdatedById,
  DateTimeOffset UpdatedAt);
