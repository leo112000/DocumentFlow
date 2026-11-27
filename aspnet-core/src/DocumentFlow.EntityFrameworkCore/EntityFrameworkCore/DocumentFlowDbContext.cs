using Abp.Zero.EntityFrameworkCore;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.MultiTenancy;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore;

public class DocumentFlowDbContext : AbpZeroDbContext<Tenant, Role, User, DocumentFlowDbContext>
{
    /* Define a DbSet for each entity of the application */

    public DocumentFlowDbContext(DbContextOptions<DocumentFlowDbContext> options)
        : base(options)
    {
    }
}
