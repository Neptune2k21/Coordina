using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Core.Persistence;

/// <summary>
/// Serializes writes that read state and then change it, such as renumbering
/// positions, per resource. A PostgreSQL advisory lock only makes other callers
/// for the same resource wait: locking rows would also block unrelated writes
/// and can deadlock with writes that update a child and then its parent.
/// </summary>
internal static class ExclusiveLock
{
  /// <summary>
  /// Runs <paramref name="action"/> in a transaction holding the lock named by
  /// <paramref name="scope"/> and <paramref name="resourceId"/>; another call
  /// with the same pair waits until this transaction ends. Re-entrant: a
  /// caller already in a transaction keeps it, and PostgreSQL lets a session
  /// take the same lock again, so writes of other modules made through the same
  /// context join it.
  /// </summary>
  public static async Task<T> RunExclusiveAsync<T>(
    this CoordinaDbContext dbContext,
    string scope,
    Guid resourceId,
    Func<CancellationToken, Task<T>> action,
    CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(dbContext);
    ArgumentException.ThrowIfNullOrWhiteSpace(scope);
    ArgumentNullException.ThrowIfNull(action);

    await using var transaction = dbContext.Database.CurrentTransaction is null
      ? await dbContext.Database.BeginTransactionAsync(cancellationToken)
      : null;

    // The scope keeps the keys of different resources apart, so a board and
    // a project with the same id never wait on each other.
    await dbContext.Database.ExecuteSqlAsync(
      $"SELECT pg_advisory_xact_lock(hashtextextended({scope + ":" + resourceId}, 0))",
      cancellationToken);

    var result = await action(cancellationToken);

    if (transaction is not null)
    {
      await transaction.CommitAsync(cancellationToken);
    }

    return result;
  }
}
