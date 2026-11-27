using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class ExecutionTokenConfiguration : IEntityTypeConfiguration<ExecutionToken>
{
    public void Configure(EntityTypeBuilder<ExecutionToken> builder)
    {
        builder.ToTable("ExecutionTokens");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.NodeId)
            .IsRequired()
            .HasMaxLength(ExecutionToken.MaxNodeIdLength);

        builder.Property(x => x.SplitNodeId)
            .HasMaxLength(ExecutionToken.MaxNodeIdLength);

        builder.Property(x => x.Status)
            .HasDefaultValue(ExecutionTokenStatus.Active);

        builder.HasIndex(x => new { x.InstanceId, x.Status })
            .HasDatabaseName("IX_ExecutionTokens_Instance_Status");

        builder.HasOne(x => x.ParentToken)
            .WithMany(x => x.ChildTokens)
            .HasForeignKey(x => x.ParentTokenId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
