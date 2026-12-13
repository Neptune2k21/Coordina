namespace Coordina.Api.Modules.Auth.Contracts;

internal sealed record ChangePasswordRequest(
  string CurrentPassword,
  string NewPassword);
