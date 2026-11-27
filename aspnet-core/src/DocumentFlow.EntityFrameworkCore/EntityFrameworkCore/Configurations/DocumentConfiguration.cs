using DocumentFlow.Documents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class DocumentConfiguration : IEntityTypeConfiguration<Document>
{
    public void Configure(EntityTypeBuilder<Document> builder)
    {
        builder.ToTable("Documents");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.DocumentNo)
            .HasMaxLength(Document.MaxDocumentNoLength);

        builder.Property(x => x.Title)
            .IsRequired()
            .HasMaxLength(Document.MaxTitleLength);

        builder.Property(x => x.CurrentStepName)
            .HasMaxLength(Document.MaxCurrentStepNameLength);

        builder.Property(x => x.Data)
            .IsRequired()
            .HasDefaultValue("{}");

        builder.Property(x => x.Status)
            .HasDefaultValue(DocumentStatus.Draft);

        builder.Property(x => x.SubmitCount)
            .HasDefaultValue(0);

        builder.Property(x => x.RowVersion)
            .IsRowVersion();

        builder.HasIndex(x => x.DocumentNo)
            .IsUnique()
            .HasFilter("[DocumentNo] IS NOT NULL")
            .HasDatabaseName("UX_Documents_DocumentNo");

        builder.HasIndex(x => new { x.CreatorUserId, x.Status, x.CreationTime })
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("IX_Documents_Creator_Status");

        builder.HasIndex(x => new { x.CreatorOuId, x.Status, x.SubmittedTime })
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("IX_Documents_Ou_Status");

        builder.HasIndex(x => new { x.TemplateId, x.Status, x.SubmittedTime })
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("IX_Documents_Template_Status");

        builder.HasOne(x => x.Template)
            .WithMany()
            .HasForeignKey(x => x.TemplateId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.TemplateVersion)
            .WithMany()
            .HasForeignKey(x => x.TemplateVersionId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.CreatorOu)
            .WithMany()
            .HasForeignKey(x => x.CreatorOuId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.FieldValues)
            .WithOne(x => x.Document)
            .HasForeignKey(x => x.DocumentId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Attachments)
            .WithOne(x => x.Document)
            .HasForeignKey(x => x.DocumentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.Histories)
            .WithOne(x => x.Document)
            .HasForeignKey(x => x.DocumentId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
