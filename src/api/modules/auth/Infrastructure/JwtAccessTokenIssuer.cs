using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Coordina.Api.Modules.Auth.Application;
using Coordina.Api.Modules.Auth.Domain;
using Microsoft.IdentityModel.Tokens;

namespace Coordina.Api.Modules.Auth.Infrastructure;

internal sealed class JwtAccessTokenIssuer(
  AuthOptions options,
  TimeProvider clock) : IAccessTokenIssuer
{
  public IssuedAccessToken Issue(UserAccount user)
  {
    var expiresAt = clock.GetUtcNow().AddMinutes(
      options.AccessTokenMinutes);
    var signingCredentials = new SigningCredentials(
      new SymmetricSecurityKey(Encoding.UTF8.GetBytes(options.SigningKey)),
      SecurityAlgorithms.HmacSha256);

    var token = new JwtSecurityToken(
      issuer: options.Issuer,
      audience: options.Audience,
      // Only the id: the profile can change, so GET /auth/me reads it from
      // the account instead of a token that may predate the change.
      claims: [new Claim(ClaimTypes.NameIdentifier, user.Id.ToString())],
      expires: expiresAt.UtcDateTime,
      signingCredentials: signingCredentials);

    return new IssuedAccessToken(
      new JwtSecurityTokenHandler().WriteToken(token),
      expiresAt);
  }
}
