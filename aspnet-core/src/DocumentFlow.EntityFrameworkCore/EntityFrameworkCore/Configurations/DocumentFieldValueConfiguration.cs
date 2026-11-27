using DocumentFlow.Documents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class DocumentFieldValueConfiguration : IEntityTypeConfiguration<DocumentFieldValue>
{
    public void Configure(EntityTypeBuilder<DocumentFieldValue> builder)
    {
        builder.ToTable("DocumentFieldValues");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.FieldKey)
            .IsRequired()
            .HasMaxLength(DocumentFieldValue.MaxFieldKeyLength);

        builder.Property(x => x.NumberValue)
            .HasColumnType("decimal(19,4)");

        builder.Property(x => x.TextValue)
            .HasMaxLength(DocumentFieldValue.MaxTextValueLength);

        builder.HasIndex(x => new { x.DocumentId, x.FieldKey })
            .IsUnique()
            .HasDatabaseName("UX_DocumentFieldValues_Doc_Key");

        builder.HasIndex(x => new { x.FieldKey, x.NumberValue })
            .HasFilter("[NumberValue] IS NOT NULL")
            .HasDatabaseName("IX_DocumentFieldValues_Key_Number");

        builder.HasIndex(x => new { x.FieldKey, x.DateValue })
            .HasFilter("[DateValue] IS NOT NULL")
            .HasDatabaseName("IX_DocumentFieldValues_Key_Date");

        builder.HasIndex(x => new { x.FieldKey, x.TextValue })
            .HasFilter("[TextValue] IS NOT NULL")
            .HasDatabaseName("IX_DocumentFieldValues_Key_Text");
    }
}
