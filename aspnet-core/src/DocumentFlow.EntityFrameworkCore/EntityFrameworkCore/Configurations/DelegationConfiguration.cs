using DocumentFlow.Delegations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class DelegationConfiguration : IEntityTypeConfiguration<Delegation>
{
    public void Configure(EntityTypeBuilder<Delegation> builder)
    {
        builder.ToTable("Delegations");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.FromUserId)
            .IsRequired();

        builder.Property(x => x.ToUserId)
            .IsRequired();

        builder.Property(x => x.StartDate)
            .IsRequired();

        builder.Property(x => x.EndDate)
            .IsRequired();

        builder.Property(x => x.Reason)
            .HasMaxLength(Delegation.MaxReasonLength);

        builder.Property(x => x.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.HasOne(x => x.FromUser)
            .WithMany()
            .HasForeignKey(x => x.FromUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.ToUser)
            .WithMany()
            .HasForeignKey(x => x.ToUserId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(x => x.Template)
            .WithMany()
            .HasForeignKey(x => x.TemplateId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(x => new { x.FromUserId, x.IsActive, x.StartDate, x.EndDate })
            .HasDatabaseName("IX_Delegations_FromUserId_Active_Range");

        builder.HasIndex(x => new { x.ToUserId, x.IsActive, x.StartDate, x.EndDate })
            .HasDatabaseName("IX_Delegations_ToUserId_Active_Range");
    }
}
