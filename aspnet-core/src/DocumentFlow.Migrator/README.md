# DocumentFlow.Migrator

Console Application dùng để chạy migrations cơ sở dữ liệu và seed dữ liệu ban đầu độc lập với Web Host.

- **Chứa:** Logic khởi chạy migration tự động, log migration và gọi các Seed Builder.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Reference `DocumentFlow.Core`, `DocumentFlow.EntityFrameworkCore`.
  - **KHÔNG ĐƯỢC:** Không reference `Application`, `Web.Core`, `Web.Host`. Không chứa controller hay API endpoint.
- **Thư mục con:**
  - `Log4Net/`: Cấu hình ghi log ra file khi chạy migration.
- **Cách dùng:** Chạy bằng lệnh `dotnet run --project aspnet-core\src\DocumentFlow.Migrator\DocumentFlow.Migrator.csproj`.
- **Quy ước:** Xem quy chuẩn và hướng dẫn chung tại [docs/conventions.md](../../../docs/conventions.md).
