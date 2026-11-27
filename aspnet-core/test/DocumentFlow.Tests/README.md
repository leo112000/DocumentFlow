# DocumentFlow.Tests

Project kiểm thử tự động tầng Unit Test và Application Service Test cho hệ thống.

- **Chứa:** Unit Test cho Domain Entity/Invariants và Application Service Tests sử dụng `Abp.TestBase` với EF Core InMemory provider.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Reference `DocumentFlow.Application`, `DocumentFlow.EntityFrameworkCore`.
  - **KHÔNG ĐƯỢC:** Không phụ thuộc HTTP Server thật hay kết nối database ngoài (InMemory DB).
- **Thư mục con:**
  - `Delegations/`: Unit test cho invariant của `Delegation` và test `DelegationAppService`.
  - `OrganizationUnits/`, `Sessions/`, `Users/`: Test nghiệp vụ các service hệ thống.
  - `DependencyInjection/`: Cấu hình đăng ký service cho môi trường test.
- **Lệnh chạy:** `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj`.
- **File mẫu:** Xem `Delegations/Delegation_Tests.cs` và `Delegations/DelegationAppService_Tests.cs` theo [docs/conventions.md](../../../docs/conventions.md#5-unit-test-mau).
