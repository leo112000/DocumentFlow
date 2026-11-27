Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Tạo entity mới theo chỉ định: `$ARGUMENTS`

Các bước thực hiện:
1. Đọc các file mẫu `Delegation`:
   - `aspnet-core/src/DocumentFlow.Core/Delegations/Delegation.cs`
   - `aspnet-core/src/DocumentFlow.EntityFrameworkCore/EntityFrameworkCore/Configurations/DelegationConfiguration.cs`
   - `aspnet-core/src/DocumentFlow.Application/Delegations/Dto/*`
   - `aspnet-core/test/DocumentFlow.Tests/Delegations/Delegation_Tests.cs`
2. Tạo Entity trong `DocumentFlow.Core` với `private` setter, constructor kiểm tra invariant (ném `UserFriendlyException` kèm error code), và các method nghiệp vụ.
3. Tạo `IEntityTypeConfiguration<T>` trong `DocumentFlow.EntityFrameworkCore/EntityFrameworkCore/Configurations/` và đăng ký `DbSet<T>` + `ApplyConfiguration` trong `DocumentFlowDbContext.cs`.
4. Tạo DTO (`<Entity>Dto`, `Create<Entity>Input`, `Get<Entities>Input`) và AutoMapper Profile trong `DocumentFlow.Application`.
5. Viết unit test thuần (không cần DB) kiểm tra toàn bộ invariant và method nghiệp vụ trong `DocumentFlow.Tests`.
6. **KHÔNG** tạo EF Core migration mới và **KHÔNG** sửa các file trong `Migrations/` đã có.
7. Chạy `dotnet build` và `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj` cho đến khi pass hoàn toàn trước khi báo xong.
