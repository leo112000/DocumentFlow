using Abp.Zero.EntityFrameworkCore;
using DocumentFlow.Authorization.Roles;
using DocumentFlow.Authorization.Users;
using DocumentFlow.Common;
using DocumentFlow.Delegations;
using DocumentFlow.Documents;
using DocumentFlow.MultiTenancy;
using DocumentFlow.Organizations;
using DocumentFlow.Templates;
using DocumentFlow.Workflows;
using Microsoft.EntityFrameworkCore;

namespace DocumentFlow.EntityFrameworkCore;

public class DocumentFlowDbContext : AbpZeroDbContext<Tenant, Role, User, DocumentFlowDbContext>
{
    // 1. Templates & Versions
    public DbSet<DocumentTemplate> DocumentTemplates { get; set; }
    public DbSet<TemplateVersion> TemplateVersions { get; set; }

    // 2. Documents & Attachments
    public DbSet<Document> Documents { get; set; }
    public DbSet<DocumentFieldValue> DocumentFieldValues { get; set; }
    public DbSet<DocumentAttachment> DocumentAttachments { get; set; }
    public DbSet<DocumentNumberSequence> DocumentNumberSequences { get; set; }

    // 3. Delegations
    public DbSet<Delegation> Delegations { get; set; }

    // 4. Workflow Runtime
    public DbSet<WorkflowInstance> WorkflowInstances { get; set; }
    public DbSet<ExecutionToken> ExecutionTokens { get; set; }
    public DbSet<WorkflowTask> WorkflowTasks { get; set; }
    public DbSet<WorkflowTaskAssignee> WorkflowTaskAssignees { get; set; }

    // 5. History & Idempotency
    public DbSet<DocumentHistory> DocumentHistories { get; set; }
    public DbSet<IdempotencyRecord> IdempotencyRecords { get; set; }

    // 6. Organization Unit Extensions
    public DbSet<OrganizationUnitUserRole> OrganizationUnitUserRoles { get; set; }

    public DocumentFlowDbContext(DbContextOptions<DocumentFlowDbContext> options)
        : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Tự động áp dụng tất cả các IEntityTypeConfiguration<T> trong assembly này
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(DocumentFlowDbContext).Assembly);
    }
}
