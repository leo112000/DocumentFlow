using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class WorkflowTaskAssigneeConfiguration : IEntityTypeConfiguration<WorkflowTaskAssignee>
{
    public void Configure(EntityTypeBuilder<WorkflowTaskAssignee> builder)
    {
        builder.ToTable("WorkflowTaskAssignees");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Comment)
            .HasMaxLength(WorkflowTaskAssignee.MaxCommentLength);

        builder.HasIndex(x => new { x.TaskId, x.UserId })
            .IsUnique()
            .HasDatabaseName("UX_WorkflowTaskAssignees_Task_User");

        builder.HasIndex(x => x.UserId)
            .HasFilter("[ActedTime] IS NULL")
            .HasDatabaseName("IX_WorkflowTaskAssignees_User_Pending");

        builder.HasIndex(x => new { x.UserId, x.ActedTime })
            .HasFilter("[ActedTime] IS NOT NULL")
            .HasDatabaseName("IX_WorkflowTaskAssignees_User_Done");

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.OriginalUser)
            .WithMany()
            .HasForeignKey(x => x.OriginalUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Delegation)
            .WithMany()
            .HasForeignKey(x => x.DelegationId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
