using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddCardIdentifiers : Migration
{
  // Keeps the keys that are valid, the oldest project's when several share one.
  // The others get theirs from the project's name, as ProjectKey does.
  private const string FillProjectKeys = """
        UPDATE projects SET key = upper(btrim(key));
        UPDATE projects SET key = NULL WHERE key !~ '^[A-Z][A-Z0-9]{1,7}$';
        UPDATE projects project SET key = NULL
        WHERE EXISTS (
          SELECT 1 FROM projects older
          WHERE older.workspace_id = project.workspace_id
            AND older.key = project.key
            AND (older.created_at, older.id) < (project.created_at, project.id));

        DO $$
        DECLARE
          project record;
          root text;
          candidate text;
          suffix int;
        BEGIN
          FOR project IN
            SELECT id, workspace_id, btrim(regexp_replace(upper(unaccent(name)), '[^A-Z0-9]+', ' ', 'g')) AS words
            FROM projects WHERE key IS NULL ORDER BY created_at, id
          LOOP
            SELECT ltrim(string_agg(left(word, 1), '' ORDER BY place), '0123456789') INTO root
            FROM unnest(string_to_array(project.words, ' ')) WITH ORDINALITY AS split(word, place)
            WHERE place <= 4;

            IF root IS NULL OR length(root) < 2 THEN
              root := left(ltrim(replace(project.words, ' ', ''), '0123456789'), 3);
            END IF;

            IF length(root) < 2 THEN
              root := 'PRJ';
            END IF;

            candidate := root;
            suffix := 2;
            WHILE EXISTS (SELECT 1 FROM projects WHERE workspace_id = project.workspace_id AND key = candidate) LOOP
              candidate := root || suffix;
              suffix := suffix + 1;
            END LOOP;

            UPDATE projects SET key = candidate WHERE id = project.id;
          END LOOP;
        END;
        $$;
        """;

  // In the order they were created; a template's cards, all created at once, in the board's order.
  private const string NumberCards = """
        UPDATE board_cards card SET number = numbered.number
        FROM (
          SELECT each.id, row_number() OVER (
            PARTITION BY each.project_id
            ORDER BY each.created_at, list.position, each.position, each.id) AS number
          FROM board_cards each
          JOIN board_lists list ON list.id = each.list_id) numbered
        WHERE numbered.id = card.id;

        UPDATE boards board SET last_card_number =
          (SELECT coalesce(max(card.number), 0) FROM board_cards card WHERE card.board_id = board.id);
        """;

  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.Sql(FillProjectKeys);

    migrationBuilder.AlterColumn<string>(
        name: "key",
        table: "projects",
        type: "character varying(8)",
        maxLength: 8,
        nullable: false,
        oldClrType: typeof(string),
        oldType: "character varying(12)",
        oldMaxLength: 12,
        oldNullable: true);

    migrationBuilder.AddColumn<int>(
        name: "last_card_number",
        table: "boards",
        type: "integer",
        nullable: true);

    migrationBuilder.AddColumn<int>(
        name: "number",
        table: "board_cards",
        type: "integer",
        nullable: true);

    migrationBuilder.Sql(NumberCards);

    migrationBuilder.AlterColumn<int>(
        name: "last_card_number",
        table: "boards",
        type: "integer",
        nullable: false,
        oldClrType: typeof(int),
        oldType: "integer",
        oldNullable: true);

    migrationBuilder.AlterColumn<int>(
        name: "number",
        table: "board_cards",
        type: "integer",
        nullable: false,
        oldClrType: typeof(int),
        oldType: "integer",
        oldNullable: true);

#pragma warning disable CA1861
    migrationBuilder.CreateIndex(
        name: "IX_projects_workspace_id_key",
        table: "projects",
        columns: new[] { "workspace_id", "key" },
        unique: true);

    migrationBuilder.CreateIndex(
        name: "IX_board_cards_project_id_number",
        table: "board_cards",
        columns: new[] { "project_id", "number" },
        unique: true);
#pragma warning restore CA1861
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropIndex(
        name: "IX_projects_workspace_id_key",
        table: "projects");

    migrationBuilder.DropIndex(
        name: "IX_board_cards_project_id_number",
        table: "board_cards");

    migrationBuilder.DropColumn(
        name: "last_card_number",
        table: "boards");

    migrationBuilder.DropColumn(
        name: "number",
        table: "board_cards");

    migrationBuilder.AlterColumn<string>(
        name: "key",
        table: "projects",
        type: "character varying(12)",
        maxLength: 12,
        nullable: true,
        oldClrType: typeof(string),
        oldType: "character varying(8)",
        oldMaxLength: 8);
  }
}
