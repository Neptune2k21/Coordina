using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Auth.Contracts;

namespace Coordina.Api.Modules.Auth.Application;

internal interface IAuthService
{
  Task<Result<AuthSession>> RegisterAsync(
    RegisterRequest request,
    CancellationToken cancellationToken);

  Task<Result<AuthSession>> LoginAsync(
    LoginRequest request,
    CancellationToken cancellationToken);

  /// <summary>
  /// Exchanges a refresh token for a new session in the same family. A token
  /// that was already used revokes the whole family: someone else has it.
  /// </summary>
  Task<Result<AuthSession>> RefreshAsync(
    string? refreshToken,
    CancellationToken cancellationToken);

  Task<Result<CurrentUserResponse>> GetProfileAsync(Guid userId, CancellationToken cancellationToken);

  Task<Result<CurrentUserResponse>> UpdateProfileAsync(
    Guid userId,
    UpdateProfileRequest request,
    CancellationToken cancellationToken);

  /// <summary>
  /// Replaces the password and signs out every other session. The sign-in of
  /// <paramref name="refreshToken"/> stays, when it is one of the user's.
  /// </summary>
  Task<Result> ChangePasswordAsync(
    Guid userId,
    ChangePasswordRequest request,
    string? refreshToken,
    CancellationToken cancellationToken);

  /// <summary>Revokes the sign-in the refresh token belongs to, if any.</summary>
  Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken);
}
