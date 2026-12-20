using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageFavouriteEntityConfiguration : IEntityTypeConfiguration<DocPageFavouriteEntity>
{
  public void Configure(EntityTypeBuilder<DocPageFavouriteEntity> builder)
  {
    builder.ToTable("doc_page_favourites");

    builder.HasKey(favourite => new { favourite.UserId, favourite.PageId });

    builder.Property(favourite => favourite.UserId).HasColumnName("user_id");
    builder.Property(favourite => favourite.PageId).HasColumnName("page_id");
    builder.Property(favourite => favourite.CreatedAt).HasColumnName("created_at").IsRequired();

    builder.HasIndex(favourite => favourite.PageId);

    builder.HasOne(favourite => favourite.Page)
      .WithMany()
      .HasForeignKey(favourite => favourite.PageId)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
