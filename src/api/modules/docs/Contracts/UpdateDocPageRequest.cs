using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// Only the fields sent change. <c>Icon</c> is an icon id such as
/// <c>ph:rocket-launch</c>; an empty one removes it.
/// </summary>
internal sealed record UpdateDocPageRequest(
  string? Title = null,
  string? Icon = null,
  [property: EnumCodes<DocPageWidth>] string? Width = null);
