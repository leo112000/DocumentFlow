using DocumentFlow.Documents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class DocumentHistoryConfiguration : IEntityTypeConfiguration<DocumentHistory>
{
    public void Configure(EntityTypeBuilder<DocumentHistory> builder)
    {
        builder.ToTable("DocumentHistories");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.NodeId)
            .HasMaxLength(DocumentHistory.MaxNodeIdLength);

        builder.Property(x => x.StepName)
            .HasMaxLength(DocumentHistory.MaxStepNameLength);

        builder.Property(x => x.Comment)
            .HasMaxLength(DocumentHistory.MaxCommentLength);

        builder.HasIndex(x => new { x.DocumentId, x.Id })
            .HasDatabaseName("IX_DocumentHistories_Document");

        builder.HasOne(x => x.Instance)
            .WithMany()
            .HasForeignKey(x => x.InstanceId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Task)
            .WithMany()
            .HasForeignKey(x => x.TaskId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ActorUser)
            .WithMany()
            .HasForeignKey(x => x.ActorUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.OnBehalfOfUser)
            .WithMany()
            .HasForeignKey(x => x.OnBehalfOfUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
