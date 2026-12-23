using Coordina.Api.Modules.Boards.Domain;
using Coordina.Api.Shared.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Boards.Infrastructure;

internal sealed class BoardEntityConfiguration
  : IEntityTypeConfiguration<BoardEntity>
{
  public void Configure(EntityTypeBuilder<BoardEntity> builder)
  {
    builder.ToTable("boards");

    builder.HasKey(board => board.Id);

    builder.Property(board => board.Id)
      .HasColumnName("id");

    builder.Property(board => board.ProjectId)
      .HasColumnName("project_id")
      .IsRequired();

    builder.Property(board => board.WorkspaceId)
      .HasColumnName("workspace_id")
      .IsRequired();

    builder.Property(board => board.Name)
      .HasColumnName("name")
      .HasMaxLength(120)
      .IsRequired();

    builder.Property(board => board.Template)
      .HasColumnName("template")
      .HasEnumCode(24)
      .IsRequired();

    // Kept apart from the cards, so deleting the last one does not free its number.
    builder.Property(board => board.LastCardNumber)
      .HasColumnName("last_card_number")
      .IsRequired();

    builder.Property(board => board.CreatedAt)
      .HasColumnName("created_at")
      .IsRequired();

    builder.Property(board => board.UpdatedAt)
      .HasColumnName("updated_at")
      .IsRequired();

    builder.HasIndex(board => new { board.WorkspaceId, board.ProjectId });
    // One board per project for v0. The web app only shows a project's board.
    builder.HasIndex(board => board.ProjectId).IsUnique();

    builder.HasOne(board => board.Project)
      .WithMany()
      .HasForeignKey(board => board.ProjectId)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
