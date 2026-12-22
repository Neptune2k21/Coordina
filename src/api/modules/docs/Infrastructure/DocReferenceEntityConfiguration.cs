using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Shared.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocReferenceEntityConfiguration : IEntityTypeConfiguration<DocReferenceEntity>
{
  public void Configure(EntityTypeBuilder<DocReferenceEntity> builder)
  {
    builder.ToTable("doc_references");

    builder.HasKey(reference => new { reference.PageId, reference.Position });

    builder.Property(reference => reference.PageId).HasColumnName("page_id");
    builder.Property(reference => reference.Position).HasColumnName("position").ValueGeneratedNever();
    builder.Property(reference => reference.Kind).HasColumnName("kind").HasEnumCode(16).IsRequired();
    // No foreign key: a page may keep the mention of a card deleted since.
    builder.Property(reference => reference.TargetId).HasColumnName("target_id").IsRequired();
    builder.Property(reference => reference.Excerpt).HasColumnName("excerpt").HasMaxLength(DocReferences.MaxExcerptLength).IsRequired();
    builder.Property(reference => reference.IsDecision).HasColumnName("is_decision").IsRequired();
    builder.Property(reference => reference.DecidedOn).HasColumnName("decided_on");
    builder.Property(reference => reference.DecidedById).HasColumnName("decided_by_id");

    builder.HasIndex(reference => new { reference.TargetId, reference.Kind });

    builder.HasOne(reference => reference.Page)
      .WithMany()
      .HasForeignKey(reference => reference.PageId)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
