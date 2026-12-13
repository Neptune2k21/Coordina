namespace Coordina.Api.Modules.Auth.Domain;

internal sealed record UserAccount(
  Guid Id,
  string Name,
  string Email,
  string NormalizedEmail,
  string PasswordHash,
  DateTimeOffset CreatedAt);
