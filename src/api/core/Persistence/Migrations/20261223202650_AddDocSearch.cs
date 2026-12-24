using Microsoft.EntityFrameworkCore.Migrations;
using NpgsqlTypes;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class AddDocSearch : Migration
{
  // Each word loses its accents, then becomes its stem.
  private const string CreateConfigurations = """
        CREATE TEXT SEARCH CONFIGURATION doc_exact (COPY = simple);
        ALTER TEXT SEARCH CONFIGURATION doc_exact
          ALTER MAPPING FOR hword, hword_part, word WITH unaccent, simple;
        CREATE TEXT SEARCH CONFIGURATION doc_french (COPY = french);
        ALTER TEXT SEARCH CONFIGURATION doc_french
          ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;
        CREATE TEXT SEARCH CONFIGURATION doc_english (COPY = english);
        ALTER TEXT SEARCH CONFIGURATION doc_english
          ALTER MAPPING FOR hword, hword_part, word WITH unaccent, english_stem;
        """;

  // The text of the pages already written, close to what DocTextReader reads:
  // headings are also in the body, and a change of style splits a word. Their next save makes it exact.
  private const string ReadPages = """
        UPDATE doc_pages page SET
          headings = left(coalesce((
            SELECT string_agg(piece #>> '{}', ' ')
            FROM jsonb_path_query(page.content, 'strict $.** ? (@.type == "heading").content[*].text', '{}', true) piece), ''), 100000),
          body = left(coalesce((
            SELECT string_agg(piece #>> '{}', ' ')
            FROM jsonb_path_query(page.content, 'strict $.** ? (@.type == "text").text', '{}', true) piece), ''), 100000)
        WHERE page.content IS NOT NULL;
        """;

  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.Sql(CreateConfigurations);

    migrationBuilder.AddColumn<string>(
        name: "body",
        table: "doc_pages",
        type: "text",
        nullable: false,
        defaultValue: "");

    migrationBuilder.AddColumn<string>(
        name: "headings",
        table: "doc_pages",
        type: "text",
        nullable: false,
        defaultValue: "");

    migrationBuilder.Sql(ReadPages);

    migrationBuilder.AddColumn<NpgsqlTsVector>(
        name: "search_words",
        table: "doc_pages",
        type: "tsvector",
        nullable: true,
        computedColumnSql: "setweight(to_tsvector('doc_exact', regexp_replace(title, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_french', regexp_replace(title, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_english', regexp_replace(title, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')), 'A') || setweight(to_tsvector('doc_exact', regexp_replace(headings, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_french', regexp_replace(headings, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_english', regexp_replace(headings, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')), 'B') || setweight(to_tsvector('doc_exact', regexp_replace(body, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_french', regexp_replace(body, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')) || to_tsvector('doc_english', regexp_replace(body, '[!-/:-@[-`{-~’«»…]+', ' ', 'g')), 'D')",
        stored: true);

    migrationBuilder.CreateIndex(
        name: "IX_doc_pages_search_words",
        table: "doc_pages",
        column: "search_words")
        .Annotation("Npgsql:IndexMethod", "gin");
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropIndex(
        name: "IX_doc_pages_search_words",
        table: "doc_pages");

    migrationBuilder.DropColumn(
        name: "search_words",
        table: "doc_pages");

    migrationBuilder.DropColumn(
        name: "body",
        table: "doc_pages");

    migrationBuilder.DropColumn(
        name: "headings",
        table: "doc_pages");

    migrationBuilder.Sql("""
            DROP TEXT SEARCH CONFIGURATION doc_exact;
            DROP TEXT SEARCH CONFIGURATION doc_french;
            DROP TEXT SEARCH CONFIGURATION doc_english;
            """);
  }
}
