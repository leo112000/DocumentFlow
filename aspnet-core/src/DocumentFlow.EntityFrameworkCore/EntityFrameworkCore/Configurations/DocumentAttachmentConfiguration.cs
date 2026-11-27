using DocumentFlow.Documents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class DocumentAttachmentConfiguration : IEntityTypeConfiguration<DocumentAttachment>
{
    public void Configure(EntityTypeBuilder<DocumentAttachment> builder)
    {
        builder.ToTable("DocumentAttachments");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.FieldKey)
            .HasMaxLength(DocumentAttachment.MaxFieldKeyLength);

        builder.Property(x => x.ColumnKey)
            .HasMaxLength(DocumentAttachment.MaxColumnKeyLength);

        builder.Property(x => x.FileName)
            .IsRequired()
            .HasMaxLength(DocumentAttachment.MaxFileNameLength);

        builder.Property(x => x.ContentType)
            .IsRequired()
            .HasMaxLength(DocumentAttachment.MaxContentTypeLength);

        builder.Property(x => x.StoragePath)
            .IsRequired()
            .HasMaxLength(DocumentAttachment.MaxStoragePathLength);

        builder.HasIndex(x => x.DocumentId)
            .HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("IX_DocumentAttachments_Document");

        builder.HasIndex(x => x.CreationTime)
            .HasFilter("[DocumentId] IS NULL")
            .HasDatabaseName("IX_DocumentAttachments_Orphan");

        builder.HasOne(x => x.CreatorUser)
            .WithMany()
            .HasForeignKey(x => x.CreatorUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
