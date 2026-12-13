namespace Coordina.Api.Modules.Auth.Contracts;

internal sealed record CurrentUserResponse(
  string Id,
  string Email,
  string Name);
