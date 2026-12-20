using System.Text.Json;

namespace Coordina.Api.Modules.Docs.Contracts;

/// <summary>
/// The whole document, in the schema version the API expects, with the
/// revision it was edited from.
/// </summary>
internal sealed record SaveDocContentRequest(
  JsonElement? Content = null,
  int? SchemaVersion = null,
  int? BaseRevision = null);
