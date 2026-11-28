using DocumentFlow.Organizations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DocumentFlow.EntityFrameworkCore.Configurations;

public class OrganizationUnitUserRoleConfiguration : IEntityTypeConfiguration<OrganizationUnitUserRole>
{
    public void Configure(EntityTypeBuilder<OrganizationUnitUserRole> builder)
    {
        builder.ToTable("OrganizationUnitUserRoles");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.OrganizationUnitId)
            .IsRequired();

        builder.Property(x => x.UserId)
            .IsRequired();

        builder.Property(x => x.RoleId)
            .IsRequired();

        builder.HasOne(x => x.OrganizationUnit)
            .WithMany()
            .HasForeignKey(x => x.OrganizationUnitId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.User)
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Role)
            .WithMany()
            .HasForeignKey(x => x.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => new { x.TenantId, x.OrganizationUnitId, x.UserId, x.RoleId })
            .IsUnique()
            .HasDatabaseName("IX_OrganizationUnitUserRoles_Tenant_OU_User_Role");

        builder.HasIndex(x => new { x.OrganizationUnitId, x.UserId })
            .HasDatabaseName("IX_OrganizationUnitUserRoles_OU_User");

        builder.HasIndex(x => new { x.OrganizationUnitId, x.RoleId })
            .HasDatabaseName("IX_OrganizationUnitUserRoles_OU_Role");
    }
}
