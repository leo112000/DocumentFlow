using DocumentFlow.Templates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class TemplateVersionConfiguration : IEntityTypeConfiguration<TemplateVersion>
{
    public void Configure(EntityTypeBuilder<TemplateVersion> builder)
    {
        builder.ToTable("TemplateVersions");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.FormSchema)
            .IsRequired();

        builder.Property(x => x.WorkflowDefinition)
            .IsRequired();

        builder.Property(x => x.ChangeNote)
            .HasMaxLength(TemplateVersion.MaxChangeNoteLength);

        builder.Property(x => x.Status)
            .HasDefaultValue(TemplateVersionStatus.Draft);

        builder.Property(x => x.RowVersion)
            .IsRowVersion();

        builder.HasIndex(x => new { x.TemplateId, x.VersionNo })
            .IsUnique()
            .HasDatabaseName("UX_TemplateVersions_Template_Version");

        builder.HasIndex(x => x.TemplateId)
            .IsUnique()
            .HasFilter("[Status] = 1 AND [IsDeleted] = 0")
            .HasDatabaseName("UX_TemplateVersions_OnePublished");

        builder.HasIndex(x => x.TemplateId)
            .IsUnique()
            .HasFilter("[Status] = 0 AND [IsDeleted] = 0")
            .HasDatabaseName("UX_TemplateVersions_OneDraft");

        builder.HasOne(x => x.PublisherUser)
            .WithMany()
            .HasForeignKey(x => x.PublisherUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
