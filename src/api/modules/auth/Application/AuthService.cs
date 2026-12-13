using System.Net.Mail;
using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Auth.Contracts;
using Coordina.Api.Modules.Auth.Domain;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Auth.Application;

internal sealed class AuthService(
  IUserStore users,
  IPasswordHasher passwordHasher,
  IAccessTokenIssuer accessTokenIssuer,
  IRefreshTokenIssuer refreshTokenIssuer,
  IRefreshTokenStore refreshTokens,
  TimeProvider clock) : IAuthService
{
  private const string NameLabel = "Name";
  private const int NameMinLength = 2;
  private const string PasswordRuleMessage = "Password must be at least 8 characters.";
  private const string DuplicateEmailMessage =
    "An account already exists with this email.";
  private const string LostRefreshRaceMessage =
    "Another request just refreshed this session. Try again with its cookie.";

  /// <summary>
  /// Two tabs reloading together send the same token; the second one is a
  /// race, not a theft, if it arrives within this window after the rotation.
  /// </summary>
  public static readonly TimeSpan RotationGracePeriod = TimeSpan.FromSeconds(10);

  public async Task<Result<AuthSession>> RegisterAsync(
    RegisterRequest request,
    CancellationToken cancellationToken)
  {
    var errors = ValidateLogin(request.Email, request.Password)
      .Required(nameof(request.Name), request.Name, NameLabel, minLength: NameMinLength);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var normalizedEmail = NormalizeEmail(request.Email);
    var existingUser = await users.FindByEmailAsync(
      normalizedEmail,
      cancellationToken);

    if (existingUser is not null)
    {
      return Error.Conflict(DuplicateEmailMessage);
    }

    var user = new UserAccount(
      Guid.NewGuid(),
      request.Name.Trim(),
      request.Email.Trim(),
      normalizedEmail,
      passwordHasher.Hash(request.Password),
      clock.GetUtcNow());

    var created = await users.CreateAsync(user, cancellationToken);

    return created
      ? Result.Success(await StartSessionAsync(user, Guid.NewGuid(), cancellationToken))
      : Error.Conflict(DuplicateEmailMessage);
  }

  public async Task<Result<AuthSession>> LoginAsync(
    LoginRequest request,
    CancellationToken cancellationToken)
  {
    var errors = ValidateLogin(request.Email, request.Password);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var user = await users.FindByEmailAsync(
      NormalizeEmail(request.Email),
      cancellationToken);

    if (user is null
      || !passwordHasher.Verify(request.Password, user.PasswordHash))
    {
      return Error.Unauthorized();
    }

    return Result.Success(await StartSessionAsync(user, Guid.NewGuid(), cancellationToken));
  }

  public async Task<Result<AuthSession>> RefreshAsync(
    string? refreshToken,
    CancellationToken cancellationToken)
  {
    var stored = string.IsNullOrEmpty(refreshToken)
      ? null
      : await refreshTokens.FindByHashAsync(refreshTokenIssuer.Hash(refreshToken), cancellationToken);
    var now = clock.GetUtcNow();

    if (stored is null || stored.ExpiresAt <= now)
    {
      return Error.Unauthorized();
    }

    if (stored.RevokedAt is { } revokedAt)
    {
      var isRecentRotation = stored.ReplacedById is not null && now - revokedAt < RotationGracePeriod;

      if (isRecentRotation)
      {
        return Error.Conflict(LostRefreshRaceMessage);
      }

      await refreshTokens.RevokeFamilyAsync(stored.FamilyId, now, cancellationToken);

      return Error.Unauthorized();
    }

    var replacementId = Guid.NewGuid();

    if (!await refreshTokens.TryRevokeAsync(stored.Id, now, replacementId, cancellationToken))
    {
      return Error.Conflict(LostRefreshRaceMessage);
    }

    // The old token is gone, so a caller that gives up now must not stop its
    // replacement from being stored: the sign-in would end with no valid token.
    var user = await users.FindByIdAsync(stored.UserId, CancellationToken.None);

    return user is null
      ? Error.Unauthorized()
      : Result.Success(await StartSessionAsync(user, stored.FamilyId, CancellationToken.None, replacementId));
  }

  public async Task<Result<CurrentUserResponse>> GetProfileAsync(
    Guid userId,
    CancellationToken cancellationToken)
  {
    var user = await users.FindByIdAsync(userId, cancellationToken);

    return user is null ? Error.Unauthorized() : Result.Success(ToResponse(user));
  }

  public async Task<Result<CurrentUserResponse>> UpdateProfileAsync(
    Guid userId,
    UpdateProfileRequest request,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var errors = ValidateName(request.Name);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var name = request.Name.Trim();

    if (!await users.UpdateNameAsync(userId, name, cancellationToken))
    {
      return Error.Unauthorized();
    }

    return await GetProfileAsync(userId, cancellationToken);
  }

  public async Task<Result> ChangePasswordAsync(
    Guid userId,
    ChangePasswordRequest request,
    string? refreshToken,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(request);

    var errors = new ValidationErrors()
      .AddIf(
        string.IsNullOrEmpty(request.CurrentPassword),
        nameof(request.CurrentPassword),
        "Current password is required.")
      .AddIf(
        !IsValidPassword(request.NewPassword),
        nameof(request.NewPassword),
        PasswordRuleMessage);

    if (errors.HasErrors)
    {
      return errors.ToError();
    }

    var user = await users.FindByIdAsync(userId, cancellationToken);

    if (user is null)
    {
      return Error.Unauthorized();
    }

    // A field error, not a 401: the caller is signed in, only this input is wrong.
    if (!passwordHasher.Verify(request.CurrentPassword, user.PasswordHash))
    {
      return Error.Validation(nameof(request.CurrentPassword), "Current password is incorrect.");
    }

    if (request.NewPassword == request.CurrentPassword)
    {
      return Error.Validation(nameof(request.NewPassword), "Choose a password different from the current one.");
    }

    var now = clock.GetUtcNow();
    var current = string.IsNullOrEmpty(refreshToken)
      ? null
      : await refreshTokens.FindByHashAsync(refreshTokenIssuer.Hash(refreshToken), cancellationToken);
    var keptFamilyId = current is { RevokedAt: null } && current.UserId == userId && current.ExpiresAt > now
      ? current.FamilyId
      : (Guid?)null;

    // Sessions go first: if the update then fails, the old password still
    // works and nothing an attacker held survives.
    await refreshTokens.RevokeUserFamiliesAsync(userId, keptFamilyId, now, cancellationToken);
    await users.UpdatePasswordHashAsync(userId, passwordHasher.Hash(request.NewPassword), cancellationToken);

    return Result.Success();
  }

  public async Task LogoutAsync(string? refreshToken, CancellationToken cancellationToken)
  {
    if (string.IsNullOrEmpty(refreshToken))
    {
      return;
    }

    var stored = await refreshTokens.FindByHashAsync(refreshTokenIssuer.Hash(refreshToken), cancellationToken);

    if (stored is not null)
    {
      await refreshTokens.RevokeFamilyAsync(stored.FamilyId, clock.GetUtcNow(), cancellationToken);
    }
  }

  private async Task<AuthSession> StartSessionAsync(
    UserAccount user,
    Guid familyId,
    CancellationToken cancellationToken,
    Guid? refreshTokenId = null)
  {
    var access = accessTokenIssuer.Issue(user);
    var refresh = refreshTokenIssuer.Issue();

    await refreshTokens.AddAsync(
      new RefreshToken(
        refreshTokenId ?? Guid.NewGuid(),
        user.Id,
        familyId,
        refresh.Hash,
        clock.GetUtcNow(),
        refresh.ExpiresAt,
        null,
        null),
      cancellationToken);

    return new AuthSession(
      new AuthResponse(
        access.AccessToken,
        access.ExpiresAt,
        ToResponse(user)),
      refresh.Token,
      refresh.ExpiresAt);
  }

  private static CurrentUserResponse ToResponse(UserAccount user) =>
    new(user.Id.ToString(), user.Email, user.Name);

  private static ValidationErrors ValidateName(string? name) =>
    new ValidationErrors()
      .Required(nameof(UpdateProfileRequest.Name), name, NameLabel, minLength: NameMinLength);

  private static ValidationErrors ValidateLogin(string? email, string? password) =>
    new ValidationErrors()
      .AddIf(
        string.IsNullOrWhiteSpace(email) || !IsValidEmail(email),
        nameof(LoginRequest.Email),
        "A valid email is required.")
      .AddIf(
        !IsValidPassword(password),
        nameof(LoginRequest.Password),
        PasswordRuleMessage);

  private static bool IsValidPassword(string? password) =>
    !string.IsNullOrWhiteSpace(password) && password.Length >= 8;

  private static bool IsValidEmail(string email)
  {
    try
    {
      _ = new MailAddress(email);
      return true;
    }
    catch (FormatException)
    {
      return false;
    }
  }

  private static string NormalizeEmail(string email) =>
    email.Trim().ToUpperInvariant();
}
