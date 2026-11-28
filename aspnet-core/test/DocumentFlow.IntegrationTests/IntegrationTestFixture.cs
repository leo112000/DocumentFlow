using DocumentFlow.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Respawn;
using System.Data.Common;
using Microsoft.Data.SqlClient;
using Xunit;

namespace DocumentFlow.IntegrationTests;

/// <summary>
/// Fixture dùng chung cho toàn bộ collection IntegrationTests.
/// Mỗi test gọi ResetAsync() để xóa dữ liệu về trạng thái sạch.
/// </summary>
public class IntegrationTestFixture : IAsyncLifetime
{
    public string ConnectionString { get; private set; } = default!;
    public DbContextOptions<DocumentFlowDbContext> DbOptions { get; private set; } = default!;

    private Respawner _respawner = default!;
    private DbConnection _connection = default!;

    public async Task InitializeAsync()
    {
        // Đọc connection string từ appsettings.IntegrationTests.json
        var config = new ConfigurationBuilder()
            .SetBasePath(AppContext.BaseDirectory)
            .AddJsonFile("appsettings.IntegrationTests.json", optional: false)
            .AddEnvironmentVariables()
            .Build();

        ConnectionString = config.GetConnectionString("IntegrationTests")
            ?? throw new InvalidOperationException(
                "Thiếu connection string 'IntegrationTests' trong appsettings.IntegrationTests.json");

        DbOptions = new DbContextOptionsBuilder<DocumentFlowDbContext>()
            .UseSqlServer(ConnectionString)
            .Options;

        // Tạo DB và chạy migration
        await using var ctx = new DocumentFlowDbContext(DbOptions);
        await ctx.Database.EnsureCreatedAsync();

        // Khởi tạo Respawn để reset state giữa các test
        _connection = new SqlConnection(ConnectionString);
        await _connection.OpenAsync();

        _respawner = await Respawner.CreateAsync(_connection, new RespawnerOptions
        {
            DbAdapter = DbAdapter.SqlServer,
            // Bỏ qua các bảng ABP system (seed data)
            TablesToIgnore =
            [
                new Respawn.Graph.Table("AbpTenants"),
                new Respawn.Graph.Table("AbpUsers"),
                new Respawn.Graph.Table("AbpRoles"),
                new Respawn.Graph.Table("AbpPermissions"),
                new Respawn.Graph.Table("AbpSettings"),
                new Respawn.Graph.Table("AbpLanguages"),
                new Respawn.Graph.Table("AbpEditions"),
            ]
        });
    }

    /// <summary>Gọi trước mỗi test để xóa dữ liệu business về trạng thái ban đầu.</summary>
    public async Task ResetDatabaseAsync()
    {
        await _respawner.ResetAsync(_connection);
    }

    public async Task DisposeAsync()
    {
        await _connection.DisposeAsync();
    }
}

/// <summary>Đánh dấu collection dùng chung một fixture (tránh tạo DB nhiều lần).</summary>
[CollectionDefinition(IntegrationTestCollection.Name)]
public class IntegrationTestCollection : ICollectionFixture<IntegrationTestFixture>
{
    public const string Name = "IntegrationTests";
}
