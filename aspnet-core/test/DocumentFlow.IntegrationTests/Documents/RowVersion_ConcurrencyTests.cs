using DocumentFlow.Documents;
using DocumentFlow.EntityFrameworkCore;
using DocumentFlow.Templates;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DocumentFlow.IntegrationTests.Documents;

/// <summary>
/// Integration test kiểm tra RowVersion concurrency với SQL Server thật.
/// InMemory provider KHÔNG hỗ trợ rowversion/timestamp nên các test này BẮT BUỘC dùng SQL thật.
/// </summary>
[Collection(IntegrationTestCollection.Name)]
public class RowVersion_ConcurrencyTests : IAsyncLifetime
{
    private readonly IntegrationTestFixture _fixture;

    public RowVersion_ConcurrencyTests(IntegrationTestFixture fixture)
    {
        _fixture = fixture;
    }

    public Task InitializeAsync() => _fixture.ResetDatabaseAsync();
    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task RowVersion_Should_Change_After_Update()
    {
        // Arrange: tạo DocumentTemplate + TemplateVersion + Document
        var (templateId, versionId, ouId) = await SeedMinimalDataAsync();
        var docId = Guid.NewGuid();

        await using (var ctx = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var doc = new Document(docId, templateId, versionId, "Test RowVersion", ouId, tenantId: 1);
            ctx.Documents.Add(doc);
            await ctx.SaveChangesAsync();
        }

        // Act: lấy RowVersion lần 1
        byte[] rowVersion1;
        await using (var ctx1 = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var doc = await ctx1.Documents.FindAsync(docId);
            Assert.NotNull(doc);
            rowVersion1 = doc!.RowVersion;
        }

        // Cập nhật để RowVersion thay đổi
        await using (var ctx2 = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var doc = await ctx2.Documents.FindAsync(docId);
            doc!.UpdateDraft("Title đã cập nhật", "{\"field1\": \"value\"}");
            await ctx2.SaveChangesAsync();
        }

        // Assert: RowVersion lần 2 phải khác lần 1
        byte[] rowVersion2;
        await using (var ctx3 = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var doc = await ctx3.Documents.FindAsync(docId);
            rowVersion2 = doc!.RowVersion;
        }

        Assert.NotEqual(rowVersion1, rowVersion2);
    }

    [Fact]
    public async Task RowVersion_Should_Throw_DbUpdateConcurrencyException_On_Stale_Token()
    {
        // Arrange
        var (templateId, versionId, ouId) = await SeedMinimalDataAsync();
        var docId = Guid.NewGuid();

        await using (var ctx = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var doc = new Document(docId, templateId, versionId, "Concurrency Test", ouId, tenantId: 1);
            ctx.Documents.Add(doc);
            await ctx.SaveChangesAsync();
        }

        // Hai context đọc cùng lúc
        await using var ctxA = new DocumentFlowDbContext(_fixture.DbOptions);
        await using var ctxB = new DocumentFlowDbContext(_fixture.DbOptions);

        var docA = await ctxA.Documents.FindAsync(docId);
        var docB = await ctxB.Documents.FindAsync(docId);

        // ctxA update trước
        docA!.UpdateDraft("Updated by A", "{}");
        await ctxA.SaveChangesAsync();

        // ctxB dùng RowVersion cũ → phải throw DbUpdateConcurrencyException
        docB!.UpdateDraft("Updated by B", "{}");

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(async () =>
        {
            await ctxB.SaveChangesAsync();
        });
    }

    [Fact]
    public async Task Unique_Index_DocumentNo_Should_Prevent_Duplicate()
    {
        // Arrange
        var (templateId, versionId, ouId) = await SeedMinimalDataAsync();
        var sameDocNo = "DOC-TEST-001";

        await using var ctx = new DocumentFlowDbContext(_fixture.DbOptions);

        var doc1 = new Document(Guid.NewGuid(), templateId, versionId, "Hồ sơ 1", ouId, tenantId: 1);
        var doc2 = new Document(Guid.NewGuid(), templateId, versionId, "Hồ sơ 2", ouId, tenantId: 1);

        // Dùng reflection tạm để set DocumentNo (vì property private setter)
        SetDocumentNo(doc1, sameDocNo);
        SetDocumentNo(doc2, sameDocNo);

        ctx.Documents.Add(doc1);
        await ctx.SaveChangesAsync();

        ctx.Documents.Add(doc2);

        // Assert: unique index UX_Documents_DocumentNo phải chặn
        await Assert.ThrowsAnyAsync<Exception>(async () =>
        {
            await ctx.SaveChangesAsync();
        });
    }

    // --- Helpers ---

    private async Task<(Guid templateId, Guid versionId, long ouId)> SeedMinimalDataAsync()
    {
        await using var ctx = new DocumentFlowDbContext(_fixture.DbOptions);

        // Template
        var template = new DocumentTemplate(
            Guid.NewGuid(), "TEST_INTEG", "Test Integration Template", tenantId: 1);
        ctx.DocumentTemplates.Add(template);

        // Version (tối giản — schema JSON rỗng)
        var version = new TemplateVersion(Guid.NewGuid(), template.Id, 1, "{\"fields\":[]}", "{\"nodes\":[],\"edges\":[]}", tenantId: 1);
        ctx.TemplateVersions.Add(version);

        await ctx.SaveChangesAsync();

        // Lấy OU đầu tiên (seed sẵn bởi ABP)
        var ou = await ctx.Set<Abp.Organizations.OrganizationUnit>().FirstAsync();

        return (template.Id, version.Id, ou.Id);
    }

    private static void SetDocumentNo(Document doc, string documentNo)
    {
        // Dùng reflection để set private property cho mục đích test
        typeof(Document)
            .GetProperty(nameof(Document.DocumentNo))!
            .SetValue(doc, documentNo);
    }
}
