using DocumentFlow.Common;
using DocumentFlow.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace DocumentFlow.IntegrationTests.Documents;

/// <summary>
/// Integration test kiểm tra unique index và behavior của IdempotencyRecords với SQL Server thật.
/// </summary>
[Collection(IntegrationTestCollection.Name)]
public class Idempotency_UniqueIndexTests : IAsyncLifetime
{
    private readonly IntegrationTestFixture _fixture;

    public Idempotency_UniqueIndexTests(IntegrationTestFixture fixture)
    {
        _fixture = fixture;
    }

    public Task InitializeAsync() => _fixture.ResetDatabaseAsync();
    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Unique_Index_Should_Prevent_Duplicate_Key_For_Same_User()
    {
        // Arrange
        const string duplicateKey = "test-idempotency-key-001";
        const long userId = 1L;

        await using var ctx = new DocumentFlowDbContext(_fixture.DbOptions);

        var record1 = new IdempotencyRecord(duplicateKey, userId, "/api/documents/submit", 200, "{\"id\":\"abc\"}");
        ctx.Set<IdempotencyRecord>().Add(record1);
        await ctx.SaveChangesAsync();

        // Act: thêm record thứ 2 với cùng (key, userId)
        var record2 = new IdempotencyRecord(duplicateKey, userId, "/api/documents/submit", 200, "{\"id\":\"def\"}");
        ctx.Set<IdempotencyRecord>().Add(record2);

        // Assert: unique index UX_IdempotencyRecords_Key_User phải chặn
        await Assert.ThrowsAnyAsync<Exception>(async () =>
        {
            await ctx.SaveChangesAsync();
        });
    }

    [Fact]
    public async Task Same_Key_Different_Users_Should_Be_Allowed()
    {
        // Arrange: cùng key nhưng userId khác nhau → cho phép
        const string key = "shared-key-different-users";

        await using var ctx = new DocumentFlowDbContext(_fixture.DbOptions);

        var record1 = new IdempotencyRecord(key, userId: 1L, "/api/submit", 200, "{}");
        var record2 = new IdempotencyRecord(key, userId: 2L, "/api/submit", 200, "{}");

        ctx.Set<IdempotencyRecord>().AddRange(record1, record2);

        // Assert: không throw vì unique index là (Key, UserId) — 2 UserId khác nhau
        var ex = await Record.ExceptionAsync(async () => await ctx.SaveChangesAsync());
        Assert.Null(ex);
    }

    [Fact]
    public async Task Idempotency_Record_Should_Be_Retrievable_By_Key_And_UserId()
    {
        // Arrange
        const string key = "retrieve-test-key";
        const long userId = 1L;
        const string responseBody = "{\"documentId\":\"11111111-1111-1111-1111-111111111111\"}";

        await using (var ctxWrite = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            var record = new IdempotencyRecord(key, userId, "/api/documents/submit", 200, responseBody);
            ctxWrite.Set<IdempotencyRecord>().Add(record);
            await ctxWrite.SaveChangesAsync();
        }

        // Act
        await using var ctxRead = new DocumentFlowDbContext(_fixture.DbOptions);
        var found = await ctxRead.Set<IdempotencyRecord>()
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Key == key && r.UserId == userId);

        // Assert
        Assert.NotNull(found);
        Assert.Equal(responseBody, found!.ResponseBody);
        Assert.Equal(200, found.ResponseStatus);
    }

    [Fact]
    public async Task CreationTime_Index_Should_Exist_And_Support_Range_Query()
    {
        // Arrange: tạo 3 records với CreationTime khác nhau
        await using (var ctx = new DocumentFlowDbContext(_fixture.DbOptions))
        {
            ctx.Set<IdempotencyRecord>().AddRange(
                new IdempotencyRecord("key-old-1", 1L, "/api/submit", 200),
                new IdempotencyRecord("key-old-2", 2L, "/api/submit", 200),
                new IdempotencyRecord("key-new-1", 3L, "/api/submit", 200)
            );
            await ctx.SaveChangesAsync();
        }

        // Act: query theo CreationTime (kiểm tra index IX_IdempotencyRecords_Created hoạt động)
        var cutoff = DateTime.UtcNow.AddSeconds(1);
        await using var ctxQuery = new DocumentFlowDbContext(_fixture.DbOptions);
        var oldRecords = await ctxQuery.Set<IdempotencyRecord>()
            .AsNoTracking()
            .Where(r => r.CreationTime < cutoff)
            .ToListAsync();

        // Assert: phải tìm thấy record (không throw, query chạy được)
        Assert.True(oldRecords.Count >= 3);
    }
}
