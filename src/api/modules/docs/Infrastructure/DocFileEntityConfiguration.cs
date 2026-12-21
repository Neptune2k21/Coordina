using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocFileEntityConfiguration : IEntityTypeConfiguration<DocFileEntity>
{
  public void Configure(EntityTypeBuilder<DocFileEntity> builder)
  {
    builder.ToTable("doc_files");

    builder.HasKey(file => file.Id);

    builder.Property(file => file.Id).HasColumnName("id");
    builder.Property(file => file.ProjectId).HasColumnName("project_id").IsRequired();
    builder.Property(file => file.PageId).HasColumnName("page_id");
    builder.Property(file => file.Name).HasColumnName("name").HasMaxLength(DocFileRules.MaxNameLength).IsRequired();
    builder.Property(file => file.ContentType).HasColumnName("content_type").HasMaxLength(DocFileRules.MaxContentTypeLength).IsRequired();
    builder.Property(file => file.Size).HasColumnName("size").IsRequired();
    builder.Property(file => file.StorageKey).HasColumnName("storage_key").HasMaxLength(200).IsRequired();
    builder.Property(file => file.UploadedById).HasColumnName("uploaded_by_id").IsRequired();
    builder.Property(file => file.CreatedAt).HasColumnName("created_at").IsRequired();

    builder.Property(file => file.ScanStatus).HasColumnName("scan_status").HasEnumCode(16).HasDefaultValue(DocFileScanStatus.Pending).IsRequired();
    builder.Property(file => file.ScannedAt).HasColumnName("scanned_at");
    builder.Property(file => file.Threat).HasColumnName("threat").HasMaxLength(DocFileRules.MaxThreatLength);
    builder.Property(file => file.UnusedSince).HasColumnName("unused_since");

    builder.HasIndex(file => file.PageId);
    builder.HasIndex(file => file.ProjectId);
    builder.HasIndex(file => file.UploadedById);
    builder.HasIndex(file => file.StorageKey);

    // Deleting a page, its project or its workspace leaves the row, without a
    // page, so DocFileSweeper knows which bytes to remove.
    builder.HasOne(file => file.Page)
      .WithMany()
      .HasForeignKey(file => file.PageId)
      .OnDelete(DeleteBehavior.SetNull);
  }
}
