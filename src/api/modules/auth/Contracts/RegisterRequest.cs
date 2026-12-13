namespace Coordina.Api.Modules.Auth.Contracts;

internal sealed record RegisterRequest(
  string Name,
  string Email,
  string Password);
