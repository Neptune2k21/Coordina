using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Coordina.Api.Core.Persistence.Migrations;

/// <inheritdoc />
public partial class ScanDocFiles : Migration
{
  /// <inheritdoc />
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.AddColumn<string>(
        name: "scan_status",
        table: "doc_files",
        type: "character varying(16)",
        maxLength: 16,
        nullable: false,
        defaultValue: "PENDING");

    migrationBuilder.AddColumn<DateTimeOffset>(
        name: "scanned_at",
        table: "doc_files",
        type: "timestamp with time zone",
        nullable: true);

    migrationBuilder.AddColumn<string>(
        name: "threat",
        table: "doc_files",
        type: "character varying(200)",
        maxLength: 200,
        nullable: true);

    migrationBuilder.AddColumn<DateTimeOffset>(
        name: "unused_since",
        table: "doc_files",
        type: "timestamp with time zone",
        nullable: true);
  }

  /// <inheritdoc />
  protected override void Down(MigrationBuilder migrationBuilder)
  {
    migrationBuilder.DropColumn(
        name: "scan_status",
        table: "doc_files");

    migrationBuilder.DropColumn(
        name: "scanned_at",
        table: "doc_files");

    migrationBuilder.DropColumn(
        name: "threat",
        table: "doc_files");

    migrationBuilder.DropColumn(
        name: "unused_since",
        table: "doc_files");
  }
}
