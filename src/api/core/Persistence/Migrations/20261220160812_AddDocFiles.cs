using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddDocFiles : Migration
{
  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.AddColumn<string>(
        name: "cover",
        table: "doc_pages",
        type: "character varying(64)",
        maxLength: 64,
        nullable: true);

    migrationBuilder.CreateTable(
        name: "doc_files",
        columns: table => new
        {
          id = table.Column<Guid>(type: "uuid", nullable: false),
          project_id = table.Column<Guid>(type: "uuid", nullable: false),
          page_id = table.Column<Guid>(type: "uuid", nullable: false),
          name = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
          content_type = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
          size = table.Column<long>(type: "bigint", nullable: false),
          storage_key = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
          uploaded_by_id = table.Column<Guid>(type: "uuid", nullable: false),
          created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_files", x => x.id);
          table.ForeignKey(
                  name: "FK_doc_files_doc_pages_page_id",
                  column: x => x.page_id,
                  principalTable: "doc_pages",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateIndex(
        name: "IX_doc_files_page_id",
        table: "doc_files",
        column: "page_id");
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropTable(
        name: "doc_files");

    migrationBuilder.DropColumn(
        name: "cover",
        table: "doc_pages");
  }
}
