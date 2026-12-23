using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Core.Persistence;

/// <summary>
/// Shared unit of work. Modules own their entities and register them through
/// <see cref="IEntityTypeConfiguration{TEntity}"/> classes; stores reach their
/// tables with <c>Set&lt;TEntity&gt;()</c>, so the core never references modules.
/// </summary>
internal sealed class CoordinaDbContext(DbContextOptions<CoordinaDbContext> options)
  : DbContext(options)
{
  protected override void OnModelCreating(ModelBuilder modelBuilder)
  {
    // Finding things by name, whatever the accents and despite typos.
    modelBuilder.HasPostgresExtension("pg_trgm").HasPostgresExtension("unaccent");
    modelBuilder.ApplyConfigurationsFromAssembly(typeof(CoordinaDbContext).Assembly);
  }
}
