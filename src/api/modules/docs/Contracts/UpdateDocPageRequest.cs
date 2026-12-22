using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// Only the fields sent change. <c>Icon</c> is an icon id such as
/// <c>ph:rocket-launch</c>; an empty one removes it. <c>Cover</c> is
/// <c>gradient:moss</c> (moss, sky, dusk, sand, rose, slate) or
/// <c>file:{id}</c>, an image uploaded to the page; an empty one removes it.
/// </summary>
internal sealed record UpdateDocPageRequest(
  string? Title = null,
  string? Icon = null,
  string? Cover = null,
  [property: EnumCodes<DocPageWidth>] string? Width = null);
