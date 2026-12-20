using System.Text.Json.Nodes;

namespace Coordina.Api.Modules.Docs.Domain;

internal sealed record DocTemplateDefinition(
  DocTemplate Template,
  string Name,
  string Description,
  string Icon,
  JsonObject Document);
