using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddDocs : Migration
{
  private static readonly string[] VisitOrderColumns = ["user_id", "visited_at"];

  private static readonly string[] SiblingOrderColumns = ["project_id", "parent_id", "position"];

  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.CreateTable(
        name: "doc_pages",
        columns: table => new
        {
          id = table.Column<Guid>(type: "uuid", nullable: false),
          project_id = table.Column<Guid>(type: "uuid", nullable: false),
          parent_id = table.Column<Guid>(type: "uuid", nullable: true),
          kind = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
          title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
          icon = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
          width = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
          access = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
          position = table.Column<int>(type: "integer", nullable: false),
          revision = table.Column<int>(type: "integer", nullable: false),
          content = table.Column<string>(type: "jsonb", nullable: true),
          created_by_id = table.Column<Guid>(type: "uuid", nullable: false),
          created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
          updated_by_id = table.Column<Guid>(type: "uuid", nullable: false),
          updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
          trashed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
          trashed_with_id = table.Column<Guid>(type: "uuid", nullable: true)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_pages", x => x.id);
          table.ForeignKey(
                  name: "FK_doc_pages_doc_pages_parent_id",
                  column: x => x.parent_id,
                  principalTable: "doc_pages",
                  principalColumn: "id");
          table.ForeignKey(
                  name: "FK_doc_pages_projects_project_id",
                  column: x => x.project_id,
                  principalTable: "projects",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateTable(
        name: "doc_page_favourites",
        columns: table => new
        {
          user_id = table.Column<Guid>(type: "uuid", nullable: false),
          page_id = table.Column<Guid>(type: "uuid", nullable: false),
          created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_page_favourites", x => new { x.user_id, x.page_id });
          table.ForeignKey(
                  name: "FK_doc_page_favourites_doc_pages_page_id",
                  column: x => x.page_id,
                  principalTable: "doc_pages",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateTable(
        name: "doc_page_grants",
        columns: table => new
        {
          page_id = table.Column<Guid>(type: "uuid", nullable: false),
          user_id = table.Column<Guid>(type: "uuid", nullable: false),
          permission = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
          created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_page_grants", x => new { x.page_id, x.user_id });
          table.ForeignKey(
                  name: "FK_doc_page_grants_doc_pages_page_id",
                  column: x => x.page_id,
                  principalTable: "doc_pages",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateTable(
        name: "doc_page_visits",
        columns: table => new
        {
          user_id = table.Column<Guid>(type: "uuid", nullable: false),
          page_id = table.Column<Guid>(type: "uuid", nullable: false),
          visited_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
        },
        constraints: table =>
        {
          table.PrimaryKey("PK_doc_page_visits", x => new { x.user_id, x.page_id });
          table.ForeignKey(
                  name: "FK_doc_page_visits_doc_pages_page_id",
                  column: x => x.page_id,
                  principalTable: "doc_pages",
                  principalColumn: "id",
                  onDelete: ReferentialAction.Cascade);
        });

    migrationBuilder.CreateIndex(
        name: "IX_doc_page_favourites_page_id",
        table: "doc_page_favourites",
        column: "page_id");

    migrationBuilder.CreateIndex(
        name: "IX_doc_page_grants_user_id",
        table: "doc_page_grants",
        column: "user_id");

    migrationBuilder.CreateIndex(
        name: "IX_doc_page_visits_page_id",
        table: "doc_page_visits",
        column: "page_id");

    migrationBuilder.CreateIndex(
        name: "IX_doc_page_visits_user_id_visited_at",
        table: "doc_page_visits",
        columns: VisitOrderColumns);

    migrationBuilder.CreateIndex(
        name: "IX_doc_pages_parent_id",
        table: "doc_pages",
        column: "parent_id");

    migrationBuilder.CreateIndex(
        name: "IX_doc_pages_project_id_parent_id_position",
        table: "doc_pages",
        columns: SiblingOrderColumns);
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropTable(
        name: "doc_page_favourites");

    migrationBuilder.DropTable(
        name: "doc_page_grants");

    migrationBuilder.DropTable(
        name: "doc_page_visits");

    migrationBuilder.DropTable(
        name: "doc_pages");
  }
}
