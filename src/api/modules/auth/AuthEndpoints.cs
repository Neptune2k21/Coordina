using Coordina.Api.Core.Http;
using Coordina.Api.Core.Results;
using Coordina.Api.Core.Security;
using Coordina.Api.Modules.Auth.Application;
using Coordina.Api.Modules.Auth.Contracts;
using Coordina.Api.Modules.Auth.Infrastructure;

namespace Coordina.Api.Modules.Auth;

internal static class AuthEndpoints
{
  public static IEndpointRouteBuilder MapAuthEndpoints(
    this IEndpointRouteBuilder app)
  {
    var group = app.MapApiGroup("/auth", "Auth");

    group.MapPost("/register", Register)
      .Produces<AuthResponse>(StatusCodes.Status201Created)
      .ProducesProblem(StatusCodes.Status429TooManyRequests)
      .AllowAnonymous()
      .RequireRateLimiting(AuthRateLimiting.Policy)
      .WithSummary("Create a workspace account")
      .WithDescription("Creates a user account, returns an access token and sets the refresh cookie. Limited per client IP, with login: 429 with Retry-After beyond the limit.");
    group.MapPost("/login", Login)
      .Produces<AuthResponse>(StatusCodes.Status200OK)
      .ProducesProblem(StatusCodes.Status429TooManyRequests)
      .AllowAnonymous()
      .RequireRateLimiting(AuthRateLimiting.Policy)
      .WithSummary("Sign in")
      .WithDescription("Authenticates a user, returns an access token and sets the refresh cookie. Limited per client IP, with register: 429 with Retry-After beyond the limit.");
    group.MapPost("/refresh", Refresh)
      .Produces<AuthResponse>(StatusCodes.Status200OK)
      .AllowAnonymous()
      .Produces<ErrorResponse>(StatusCodes.Status409Conflict)
      .WithSummary("Refresh the session")
      .WithDescription("Exchanges the refresh cookie for a new access token and a new refresh cookie. A refresh token used twice revokes its whole sign-in, except just after its first use: that is a race, answered with 409 and the cookie left alone, so retry. Requires the X-Requested-With header.");
    group.MapPost("/logout", Logout)
      .Produces(StatusCodes.Status204NoContent)
      .AllowAnonymous()
      .WithSummary("Sign out")
      .WithDescription("Revokes the sign-in of the refresh cookie and clears it. Requires the X-Requested-With header.");
    group.MapGet("/me", GetCurrentUser)
      .Produces<CurrentUserResponse>(StatusCodes.Status200OK)
      .WithSummary("Get current user")
      .WithDescription("Returns the account the bearer token belongs to.");
    group.MapPatch("/me", UpdateCurrentUser)
      .Produces<CurrentUserResponse>(StatusCodes.Status200OK)
      .WithSummary("Update current user")
      .WithDescription("Changes the display name. Other members see it at once; the email cannot change.");
    group.MapPost("/me/password", ChangePassword)
      .Produces(StatusCodes.Status204NoContent)
      .ProducesProblem(StatusCodes.Status429TooManyRequests)
      .RequireRateLimiting(AuthRateLimiting.Policy)
      .WithSummary("Change password")
      .WithDescription("Replaces the password after checking the current one: a wrong one is a 400 on currentPassword, so the caller stays signed in. Signs out every other session; the one of the refresh cookie, if sent, stays. Their access tokens still work until they expire. Limited per client IP, with login and register.");

    return app;
  }

  private static async Task<IResult> Register(
    RegisterRequest request,
    HttpResponse response,
    IAuthService authService,
    CancellationToken cancellationToken)
  {
    var result = await authService.RegisterAsync(request, cancellationToken);

    if (!result.IsSuccess)
    {
      return result.Error.ToHttpResult();
    }

    RefreshTokenCookie.Write(response, result.Value);
    return Results.Created("/auth/me", result.Value.Response);
  }

  private static async Task<IResult> Login(
    LoginRequest request,
    HttpResponse response,
    IAuthService authService,
    CancellationToken cancellationToken)
  {
    var result = await authService.LoginAsync(request, cancellationToken);

    if (!result.IsSuccess)
    {
      return result.Error.ToHttpResult();
    }

    RefreshTokenCookie.Write(response, result.Value);
    return Results.Ok(result.Value.Response);
  }

  private static async Task<IResult> Refresh(
    HttpContext context,
    IAuthService authService,
    CancellationToken cancellationToken)
  {
    if (!RefreshTokenCookie.HasCsrfHeader(context.Request))
    {
      return MissingCsrfHeader();
    }

    var result = await authService.RefreshAsync(RefreshTokenCookie.Read(context.Request), cancellationToken);

    if (!result.IsSuccess)
    {
      // A conflict means another request just replaced the cookie: clearing it
      // here would sign the user out.
      if (result.Error.Kind != ErrorKind.Conflict)
      {
        RefreshTokenCookie.Clear(context.Response);
      }

      return result.Error.ToHttpResult();
    }

    RefreshTokenCookie.Write(context.Response, result.Value);
    return Results.Ok(result.Value.Response);
  }

  private static async Task<IResult> Logout(
    HttpContext context,
    IAuthService authService,
    CancellationToken cancellationToken)
  {
    if (!RefreshTokenCookie.HasCsrfHeader(context.Request))
    {
      return MissingCsrfHeader();
    }

    await authService.LogoutAsync(RefreshTokenCookie.Read(context.Request), cancellationToken);
    RefreshTokenCookie.Clear(context.Response);

    return Results.NoContent();
  }

  private static IResult MissingCsrfHeader() =>
    Results.Problem(
      $"Send the {RefreshTokenCookie.CsrfHeader} header with requests that use the refresh cookie.",
      statusCode: StatusCodes.Status403Forbidden);

  private static async Task<IResult> GetCurrentUser(
    CurrentUser user,
    IAuthService authService,
    CancellationToken cancellationToken) =>
    (await authService.GetProfileAsync(user.Id, cancellationToken)).ToOkResult();

  private static async Task<IResult> ChangePassword(
    ChangePasswordRequest request,
    CurrentUser user,
    HttpRequest httpRequest,
    IAuthService authService,
    CancellationToken cancellationToken) =>
    (await authService.ChangePasswordAsync(
      user.Id,
      request,
      RefreshTokenCookie.Read(httpRequest),
      cancellationToken)).ToNoContentResult();

  private static async Task<IResult> UpdateCurrentUser(
    UpdateProfileRequest request,
    CurrentUser user,
    IAuthService authService,
    CancellationToken cancellationToken) =>
    (await authService.UpdateProfileAsync(user.Id, request, cancellationToken)).ToOkResult();
}
