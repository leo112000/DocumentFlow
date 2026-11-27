using Abp.Zero.EntityFrameworkCore;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Delegations;
using DocumentFlow.EntityFrameworkCore.Configurations;
using DocumentFlow.MultiTenancy;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore;

public class DocumentFlowDbContext : AbpZeroDbContext<Tenant, Role, User, DocumentFlowDbContext>
{
    public DbSet<Delegation> Delegations { get; set; }

    public DocumentFlowDbContext(DbContextOptions<DocumentFlowDbContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfiguration(new DelegationConfiguration());
    }
}
