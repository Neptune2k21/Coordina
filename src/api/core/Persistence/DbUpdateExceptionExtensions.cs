using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Coordina.Api.Core.Persistence;

internal static class DbUpdateExceptionExtensions
{
  /// <summary>
  /// Whether a unique index refused the save: another request wrote the same
  /// thing first. Checking before saving cannot catch that, only the index can.
  /// </summary>
  public static bool IsUniqueViolation(this DbUpdateException exception)
  {
    ArgumentNullException.ThrowIfNull(exception);

    return exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
  }
}
