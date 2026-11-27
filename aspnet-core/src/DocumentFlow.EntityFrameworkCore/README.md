# DocumentFlow.EntityFrameworkCore

Tầng Hạ tầng (Infrastructure) đảm nhiệm việc lưu trữ dữ liệu và cấu hình ORM với SQL Server.

- **Chứa:** `DocumentFlowDbContext`, Fluent API `IEntityTypeConfiguration<T>`, EF Core Migrations, và Data Seed.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Chỉ reference `DocumentFlow.Core`.
  - **KHÔNG ĐƯỢC:** Không reference `Application`, `Web.Core`, `Web.Host`, `Migrator`. Không chứa logic nghiệp vụ hay AppService.
- **Thư mục con:**
  - `EntityFrameworkCore/`: `DocumentFlowDbContext` và các cấu hình bảng `Configurations/`.
  - `Migrations/`: Danh sách migration tự sinh của EF Core (không tự sửa file tại đây).
  - `Seed/`: Dữ liệu khởi tạo (Host, Tenant, Edition, Languages, Admin User).
- **File mẫu:** Xem `EntityFrameworkCore/Configurations/DelegationConfiguration.cs` theo [docs/conventions.md](../../../docs/conventions.md#2-entity-configuration-mau-delegationconfigurationcs).
