using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.OpenApi;

namespace Coordina.Api.Modules.Docs.Contracts;

internal sealed record DocTemplateResponse(
  [property: EnumCodes<DocTemplate>] string Template,
  string Name,
  string Description,
  string Icon);
