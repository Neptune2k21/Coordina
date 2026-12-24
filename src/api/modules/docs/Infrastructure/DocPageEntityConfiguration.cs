using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Modules.Docs.Infrastructure;

internal sealed class DocPageEntityConfiguration : IEntityTypeConfiguration<DocPageEntity>
{
  // Each part as written, then as French and English stems, so "deploy" finds
  // "deployed" whichever of the two the page is in. A match in the title (A)
  // weighs more than in a heading (B) or in the text (D).
  private static readonly string SearchWordsSql =
    string.Join(" || ", new[] { ("title", 'A'), ("headings", 'B'), ("body", 'D') }.Select(part =>
      $"setweight({string.Join(" || ", DocSearchSql.Configurations.Select(configuration =>
        $"to_tsvector('{configuration}', regexp_replace({part.Item1}, '{DocSearchSql.Signs}', ' ', 'g'))"))}, '{part.Item2}')"));

  public void Configure(EntityTypeBuilder<DocPageEntity> builder)
  {
    builder.ToTable("doc_pages");

    builder.HasKey(page => page.Id);

    builder.Property(page => page.Id).HasColumnName("id");
    builder.Property(page => page.ProjectId).HasColumnName("project_id").IsRequired();
    builder.Property(page => page.ParentId).HasColumnName("parent_id");

    builder.Property(page => page.Kind)
      .HasColumnName("kind")
      .HasEnumCode(16)
      .IsRequired();

    builder.Property(page => page.Title)
      .HasColumnName("title")
      .HasMaxLength(DocRules.MaxTitleLength)
      .IsRequired();

    builder.Property(page => page.Cover)
      .HasColumnName("cover")
      .HasMaxLength(DocCover.MaxLength);

    builder.Property(page => page.Icon)
      .HasColumnName("icon")
      .HasMaxLength(DocRules.MaxIconLength);

    builder.Property(page => page.Width)
      .HasColumnName("width")
      .HasEnumCode(16)
      .IsRequired();

    builder.Property(page => page.Access)
      .HasColumnName("access")
      .HasEnumCode(16)
      .IsRequired();

    builder.Property(page => page.Position).HasColumnName("position").IsRequired();
    builder.Property(page => page.Revision).HasColumnName("revision").IsRequired();
    builder.Property(page => page.Content).HasColumnName("content").HasColumnType("jsonb");
    builder.Property(page => page.CreatedById).HasColumnName("created_by_id").IsRequired();
    builder.Property(page => page.CreatedAt).HasColumnName("created_at").IsRequired();
    builder.Property(page => page.UpdatedById).HasColumnName("updated_by_id").IsRequired();
    builder.Property(page => page.UpdatedAt).HasColumnName("updated_at").IsRequired();
    builder.Property(page => page.TrashedAt).HasColumnName("trashed_at");
    builder.Property(page => page.TrashedWithId).HasColumnName("trashed_with_id");

    builder.HasIndex(page => new { page.ProjectId, page.ParentId, page.Position });

    ConfigureSearch(builder);
    ConfigureRelations(builder);
  }

  private static void ConfigureRelations(EntityTypeBuilder<DocPageEntity> builder)
  {
    builder.HasOne(page => page.Project)
      .WithMany()
      .HasForeignKey(page => page.ProjectId)
      .OnDelete(DeleteBehavior.Cascade);

    // A page and its subpages go in one statement, so the check waits for its end.
    builder.HasOne(page => page.Parent)
      .WithMany()
      .HasForeignKey(page => page.ParentId)
      .OnDelete(DeleteBehavior.NoAction);
  }

  private static void ConfigureSearch(EntityTypeBuilder<DocPageEntity> builder)
  {
    builder.Property(page => page.Headings).HasColumnName("headings").IsRequired();
    builder.Property(page => page.Body).HasColumnName("body").IsRequired();
    builder.Property(page => page.SearchWords)
      .HasColumnName("search_words")
      .HasColumnType("tsvector")
      .HasComputedColumnSql(SearchWordsSql, stored: true);

    builder.HasIndex(page => page.SearchWords).HasMethod("gin");
  }
}
