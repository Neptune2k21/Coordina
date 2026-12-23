using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddNameSearch : Migration
{
  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.AlterDatabase()
        .Annotation("Npgsql:PostgresExtension:pg_trgm", ",,")
        .Annotation("Npgsql:PostgresExtension:unaccent", ",,");
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.AlterDatabase()
        .OldAnnotation("Npgsql:PostgresExtension:pg_trgm", ",,")
        .OldAnnotation("Npgsql:PostgresExtension:unaccent", ",,");
  }
}
