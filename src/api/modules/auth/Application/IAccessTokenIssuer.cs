using Coordina.Api.Modules.Auth.Domain;

namespace Coordina.Api.Modules.Auth.Application;

internal interface IAccessTokenIssuer
{
  IssuedAccessToken Issue(UserAccount user);
}

internal sealed record IssuedAccessToken(
  string AccessToken,
  DateTimeOffset ExpiresAt);
