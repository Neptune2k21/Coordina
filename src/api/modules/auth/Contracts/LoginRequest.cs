namespace Coordina.Api.Modules.Auth.Contracts;

internal sealed record LoginRequest(
  string Email,
  string Password);
