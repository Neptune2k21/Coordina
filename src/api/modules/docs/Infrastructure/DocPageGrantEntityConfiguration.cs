using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageGrantEntityConfiguration : IEntityTypeConfiguration<DocPageGrantEntity>
{
  public void Configure(EntityTypeBuilder<DocPageGrantEntity> builder)
  {
    builder.ToTable("doc_page_grants");

    builder.HasKey(grant => new { grant.PageId, grant.UserId });

    builder.Property(grant => grant.PageId).HasColumnName("page_id");
    builder.Property(grant => grant.UserId).HasColumnName("user_id");

    builder.Property(grant => grant.Permission)
      .HasColumnName("permission")
      .HasConversion(permission => EnumCode.Format(permission), value => EnumCode.Parse<DocPermission>(value))
      .HasMaxLength(16)
      .IsRequired();

    builder.Property(grant => grant.CreatedAt).HasColumnName("created_at").IsRequired();

    builder.HasIndex(grant => grant.UserId);

    builder.HasOne(grant => grant.Page)
      .WithMany()
      .HasForeignKey(grant => grant.PageId)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
