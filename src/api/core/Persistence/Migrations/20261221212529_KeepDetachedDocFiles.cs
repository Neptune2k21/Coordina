using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class KeepDetachedDocFiles : Migration
{
  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropForeignKey(
        name: "FK_doc_files_doc_pages_page_id",
        table: "doc_files");

    migrationBuilder.AlterColumn<Guid>(
        name: "page_id",
        table: "doc_files",
        type: "uuid",
        nullable: true,
        oldClrType: typeof(Guid),
        oldType: "uuid");

    migrationBuilder.CreateIndex(
        name: "IX_doc_files_project_id",
        table: "doc_files",
        column: "project_id");

    migrationBuilder.CreateIndex(
        name: "IX_doc_files_storage_key",
        table: "doc_files",
        column: "storage_key");

    migrationBuilder.CreateIndex(
        name: "IX_doc_files_uploaded_by_id",
        table: "doc_files",
        column: "uploaded_by_id");

    migrationBuilder.AddForeignKey(
        name: "FK_doc_files_doc_pages_page_id",
        table: "doc_files",
        column: "page_id",
        principalTable: "doc_pages",
        principalColumn: "id",
        onDelete: ReferentialAction.SetNull);
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropForeignKey(
        name: "FK_doc_files_doc_pages_page_id",
        table: "doc_files");

    migrationBuilder.DropIndex(
        name: "IX_doc_files_project_id",
        table: "doc_files");

    migrationBuilder.DropIndex(
        name: "IX_doc_files_storage_key",
        table: "doc_files");

    migrationBuilder.DropIndex(
        name: "IX_doc_files_uploaded_by_id",
        table: "doc_files");

    migrationBuilder.AlterColumn<Guid>(
        name: "page_id",
        table: "doc_files",
        type: "uuid",
        nullable: false,
        defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
        oldClrType: typeof(Guid),
        oldType: "uuid",
        oldNullable: true);

    migrationBuilder.AddForeignKey(
        name: "FK_doc_files_doc_pages_page_id",
        table: "doc_files",
        column: "page_id",
        principalTable: "doc_pages",
        principalColumn: "id",
        onDelete: ReferentialAction.Cascade);
  }
}
