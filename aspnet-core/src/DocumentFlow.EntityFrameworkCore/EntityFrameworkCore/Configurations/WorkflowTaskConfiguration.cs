using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class WorkflowTaskConfiguration : IEntityTypeConfiguration<WorkflowTask>
{
    public void Configure(EntityTypeBuilder<WorkflowTask> builder)
    {
        builder.ToTable("WorkflowTasks");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.NodeId)
            .IsRequired()
            .HasMaxLength(WorkflowTask.MaxNodeIdLength);

        builder.Property(x => x.StepName)
            .IsRequired()
            .HasMaxLength(WorkflowTask.MaxStepNameLength);

        builder.Property(x => x.ApprovalMode)
            .HasDefaultValue(ApprovalMode.Any);

        builder.Property(x => x.Status)
            .HasDefaultValue(WorkflowTaskStatus.Pending);

        builder.Property(x => x.RowVersion)
            .IsRowVersion();

        builder.HasIndex(x => new { x.DocumentId, x.CreationTime })
            .HasDatabaseName("IX_WorkflowTasks_Document");

        builder.HasIndex(x => new { x.InstanceId, x.Status })
            .HasDatabaseName("IX_WorkflowTasks_Instance_Status");

        builder.HasIndex(x => x.TokenId)
            .IsUnique()
            .HasFilter("[Status] = 0")
            .HasDatabaseName("UX_WorkflowTasks_Token_Pending");

        builder.HasOne(x => x.Document)
            .WithMany()
            .HasForeignKey(x => x.DocumentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Token)
            .WithMany()
            .HasForeignKey(x => x.TokenId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(x => x.Assignees)
            .WithOne(x => x.Task)
            .HasForeignKey(x => x.TaskId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
