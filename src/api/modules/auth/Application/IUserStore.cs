using Coordina.Api.Modules.Auth.Domain;

namespace Coordina.Api.Modules.Auth.Application;

internal interface IUserStore
{
  Task<UserAccount?> FindByIdAsync(
    Guid userId,
    CancellationToken cancellationToken);

  Task<UserAccount?> FindByEmailAsync(
    string normalizedEmail,
    CancellationToken cancellationToken);

  Task<bool> CreateAsync(
    UserAccount user,
    CancellationToken cancellationToken);

  /// <summary>Returns <c>false</c> when no account has this id.</summary>
  Task<bool> UpdateNameAsync(
    Guid userId,
    string name,
    CancellationToken cancellationToken);

  Task UpdatePasswordHashAsync(
    Guid userId,
    string passwordHash,
    CancellationToken cancellationToken);
}
