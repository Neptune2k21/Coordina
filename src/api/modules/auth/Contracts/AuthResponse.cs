namespace Coordina.Api.Modules.Auth.Contracts;

internal sealed record AuthResponse(
  string AccessToken,
  DateTimeOffset ExpiresAt,
  CurrentUserResponse User);
