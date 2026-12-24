using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Coordina.Api.Core.Persistence;

/// <summary>
/// Shared unit of work. Modules own their entities and register them through
/// <see cref="IEntityTypeConfiguration{TEntity}"/> classes; stores reach their
/// tables with <c>Set&lt;TEntity&gt;()</c>, so the core never references modules.
/// </summary>
internal sealed class CoordinaDbContext(DbContextOptions<CoordinaDbContext> options)
  : DbContext(options)
{
  // A search index column (tsvector) is one value to the database, though .NET can enumerate it.
  protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
    optionsBuilder.ConfigureWarnings(warnings => warnings.Ignore(CoreEventId.AccidentalScalarCollection));

  protected override void OnModelCreating(ModelBuilder modelBuilder)
  {
    // Finding things by name, whatever the accents and despite typos.
    modelBuilder.HasPostgresExtension("pg_trgm").HasPostgresExtension("unaccent");
    modelBuilder.ApplyConfigurationsFromAssembly(typeof(CoordinaDbContext).Assembly);
  }
}
