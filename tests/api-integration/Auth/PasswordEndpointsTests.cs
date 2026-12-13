using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Coordina.Api.Integration.Tests.Support;
using Coordina.Testing;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;

namespace Coordina.Api.Integration.Tests.Auth;

public sealed class PasswordEndpointsTests(ApiTestApplicationFactory factory)
  : ApiTest(factory)
{
  private const string NewPassword = "NewPassword456!";

  private readonly string _email = ApiTestClient.UniqueEmail("password");

  [Fact]
  public async Task ChangePassword_SignsInWithTheNewPasswordOnly()
  {
    var session = await SignInAsync(register: true);

    using var changed = await ChangePasswordAsync(session, ApiTestClient.Password, NewPassword);
    using var withOld = await LoginAsync(ApiTestClient.Password);
    using var withNew = await LoginAsync(NewPassword);

    Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
    Assert.Equal(HttpStatusCode.Unauthorized, withOld.StatusCode);
    Assert.Equal(HttpStatusCode.OK, withNew.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_SignsOutOtherSessions_AndKeepsThisOne()
  {
    var session = await SignInAsync(register: true);
    var other = await SignInAsync();

    using var changed = await ChangePasswordAsync(session, ApiTestClient.Password, NewPassword);
    using var refreshedHere = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", session.Cookie);
    using var refreshedElsewhere = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", other.Cookie);

    Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
    Assert.Equal(HttpStatusCode.OK, refreshedHere.StatusCode);
    Assert.Equal(HttpStatusCode.Unauthorized, refreshedElsewhere.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_WithoutTheRefreshCookie_SignsOutEverySession()
  {
    var session = await SignInAsync(register: true);

    using var changed = await ChangePasswordAsync(session with { Cookie = null }, ApiTestClient.Password, NewPassword);
    using var refreshed = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", session.Cookie);

    Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
    Assert.Equal(HttpStatusCode.Unauthorized, refreshed.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_WithAnotherUsersCookie_LeavesTheirSessionAlone()
  {
    var session = await SignInAsync(register: true);
    using var stranger = await Api.Http.PostAsJsonAsync(
      "/auth/register",
      new { name = "Grace", email = ApiTestClient.UniqueEmail("stranger"), password = ApiTestClient.Password });
    var strangerCookie = RefreshCookie.Of(stranger);

    using var changed = await ChangePasswordAsync(session with { Cookie = strangerCookie }, ApiTestClient.Password, NewPassword);
    using var ownRefresh = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", session.Cookie);
    using var strangerRefresh = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", strangerCookie);

    Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);
    Assert.Equal(HttpStatusCode.Unauthorized, ownRefresh.StatusCode);
    Assert.Equal(HttpStatusCode.OK, strangerRefresh.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_WithAWrongCurrentPassword_Returns400_AndChangesNothing()
  {
    var session = await SignInAsync(register: true);
    var other = await SignInAsync();

    using var changed = await ChangePasswordAsync(session, "WrongPassword1!", NewPassword);
    using var me = await Api.SendAsync(HttpMethod.Get, "/auth/me", session.AccessToken);
    using var refreshedElsewhere = await RefreshCookie.PostAsync(Api.Http, "/auth/refresh", other.Cookie);
    using var withOld = await LoginAsync(ApiTestClient.Password);

    Assert.Equal(HttpStatusCode.BadRequest, changed.StatusCode);
    var problem = await changed.Content.ReadFromJsonAsync<ValidationProblemDetails>();
    Assert.Equal(["Current password is incorrect."], problem!.Errors["CurrentPassword"]);
    Assert.False(changed.Headers.Contains("Set-Cookie"));
    Assert.Equal(HttpStatusCode.OK, me.StatusCode);
    Assert.Equal(HttpStatusCode.OK, refreshedElsewhere.StatusCode);
    Assert.Equal(HttpStatusCode.OK, withOld.StatusCode);
  }

  [Theory]
  [InlineData("", NewPassword, "CurrentPassword")]
  [InlineData(ApiTestClient.Password, "short", "NewPassword")]
  [InlineData(ApiTestClient.Password, "        ", "NewPassword")]
  [InlineData(ApiTestClient.Password, ApiTestClient.Password, "NewPassword")]
  public async Task ChangePassword_WithAnInvalidField_Returns400_AndKeepsThePassword(
    string currentPassword,
    string newPassword,
    string field)
  {
    var session = await SignInAsync(register: true);

    using var changed = await ChangePasswordAsync(session, currentPassword, newPassword);
    using var withOld = await LoginAsync(ApiTestClient.Password);

    Assert.Equal(HttpStatusCode.BadRequest, changed.StatusCode);
    var problem = await changed.Content.ReadFromJsonAsync<ValidationProblemDetails>();
    Assert.Equal([field], problem!.Errors.Keys);
    Assert.Equal(HttpStatusCode.OK, withOld.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_WithoutAToken_IsUnauthorized()
  {
    using var response = await Api.Http.PostAsJsonAsync(
      "/auth/me/password",
      new { currentPassword = ApiTestClient.Password, newPassword = NewPassword });

    Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
  }

  [Fact]
  public async Task ChangePassword_SharesTheLimitWithLogin()
  {
    const int PermitLimit = 2;
    var session = await SignInAsync(register: true);
    using var client = Factory
      .WithWebHostBuilder(builder => builder.UseSetting("RateLimiting:Auth:PermitLimit", PermitLimit.ToString(CultureInfo.InvariantCulture)))
      .CreateClient();

    for (var attempt = 0; attempt < PermitLimit; attempt++)
    {
      using var login = await client.PostAsJsonAsync("/auth/login", new { email = _email, password = "WrongPassword1!" });
    }

    using var request = PasswordRequest(session, "WrongPassword1!", NewPassword);
    using var rejected = await client.SendAsync(request);

    Assert.Equal(HttpStatusCode.TooManyRequests, rejected.StatusCode);
  }

  private async Task<Session> SignInAsync(bool register = false)
  {
    using var response = register
      ? await Api.Http.PostAsJsonAsync("/auth/register", new { name = "Ada", email = _email, password = ApiTestClient.Password })
      : await LoginAsync(ApiTestClient.Password);
    var auth = await AuthorizedRequests.ReadSuccessAsync<AuthResponse>(response);

    return new Session(auth.AccessToken, RefreshCookie.Of(response));
  }

  private Task<HttpResponseMessage> LoginAsync(string password) =>
    Api.Http.PostAsJsonAsync("/auth/login", new { email = _email, password });

  private async Task<HttpResponseMessage> ChangePasswordAsync(Session session, string currentPassword, string newPassword)
  {
    using var request = PasswordRequest(session, currentPassword, newPassword);

    return await Api.Http.SendAsync(request);
  }

  private static HttpRequestMessage PasswordRequest(Session session, string currentPassword, string newPassword)
  {
    var request = new HttpRequestMessage(HttpMethod.Post, new Uri("/auth/me/password", UriKind.Relative))
    {
      Content = JsonContent.Create(new { currentPassword, newPassword })
    };
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);

    if (session.Cookie is not null)
    {
      RefreshCookie.Attach(request, session.Cookie);
    }

    return request;
  }

  private sealed record Session(string AccessToken, string? Cookie);
}
