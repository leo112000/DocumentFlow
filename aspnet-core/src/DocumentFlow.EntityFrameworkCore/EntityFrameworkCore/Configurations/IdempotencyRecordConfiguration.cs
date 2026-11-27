using DocumentFlow.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class IdempotencyRecordConfiguration : IEntityTypeConfiguration<IdempotencyRecord>
{
    public void Configure(EntityTypeBuilder<IdempotencyRecord> builder)
    {
        builder.ToTable("IdempotencyRecords");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Key)
            .IsRequired()
            .HasMaxLength(IdempotencyRecord.MaxKeyLength);

        builder.Property(x => x.RequestPath)
            .IsRequired()
            .HasMaxLength(IdempotencyRecord.MaxRequestPathLength);

        builder.HasIndex(x => new { x.Key, x.UserId })
            .IsUnique()
            .HasDatabaseName("UX_IdempotencyRecords_Key_User");

        builder.HasIndex(x => x.CreationTime)
            .HasDatabaseName("IX_IdempotencyRecords_Created");

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
