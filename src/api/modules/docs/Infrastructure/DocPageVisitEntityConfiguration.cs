using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageVisitEntityConfiguration : IEntityTypeConfiguration<DocPageVisitEntity>
{
  public void Configure(EntityTypeBuilder<DocPageVisitEntity> builder)
  {
    builder.ToTable("doc_page_visits");

    builder.HasKey(visit => new { visit.UserId, visit.PageId });

    builder.Property(visit => visit.UserId).HasColumnName("user_id");
    builder.Property(visit => visit.PageId).HasColumnName("page_id");
    builder.Property(visit => visit.VisitedAt).HasColumnName("visited_at").IsRequired();

    builder.HasIndex(visit => visit.PageId);
    builder.HasIndex(visit => new { visit.UserId, visit.VisitedAt });

    builder.HasOne(visit => visit.Page)
      .WithMany()
      .HasForeignKey(visit => visit.PageId)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
