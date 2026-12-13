namespace Coordina.Api.Modules.Auth.Application;

internal interface IPasswordHasher
{
  string Hash(string password);

  bool Verify(string password, string passwordHash);
}
