using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddDocReferences : Migration
{
  private static readonly string[] TargetColumns = ["target_id", "kind"];

  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.CreateTable(
        name: "doc_references",
        columns: table => new
        {
          page_id = table.Column<Guid>(type: "uuid", nullable: false),
          position = table.Column<int>(type: "integer", nullable: false),
          kind = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
          target_id = table.Column<Guid>(type: "uuid", nullable: false),
          excerpt = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
          is_decision = table.Column<bool>(type: "boolean", nullable: false),
          decided_on = table.Column<DateOnly>(type: "date", nullable: true),
          decided_by_id = table.Column<Guid>(type: "uuid", nullable: true)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_references", x => new { x.page_id, x.position });
          table.ForeignKey(
                  name: "FK_doc_references_doc_pages_page_id",
                  column: x => x.page_id,
                  principalTable: "doc_pages",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateIndex(
        name: "IX_doc_references_target_id_kind",
        table: "doc_references",
        columns: TargetColumns);
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropTable(
        name: "doc_references");
  }
}
