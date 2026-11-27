# DocumentFlow

DocumentFlow là hệ thống quản lý hồ sơ và quy trình phê duyệt động cho doanh nghiệp. Quản trị viên có thể tự cấu hình biểu mẫu, quy trình xử lý và phân quyền linh hoạt mà không cần can thiệp mã nguồn.

---

## 1. Yêu cầu môi trường

- **.NET SDK**: Phiên bản **9.0** trở lên (`dotnet --version`)
- **Node.js**: Phiên bản **18.x** hoặc **20.x** LTS & **npm** 9+
- **Cơ sở dữ liệu**: **SQL Server** (LocalDB, SQL Express hoặc SQL Server 2019/2022)
- **Hệ điều hành**: Windows, macOS, hoặc Linux

---

## 2. Các bước cài đặt và khởi chạy

Tất cả các lệnh dưới đây đã được xác minh thành công theo tiêu chuẩn tại [AGENTS.md](AGENTS.md).

### Bước 1: Khởi tạo cơ sở dữ liệu và seed dữ liệu mẫu
Cấu hình chuỗi kết nối trong `aspnet-core/src/DocumentFlow.Web.Host/appsettings.json`, sau đó chạy Migrator để tự động tạo schema DB và seed tài khoản:
```powershell
dotnet run --project aspnet-core\src\DocumentFlow.Migrator\DocumentFlow.Migrator.csproj
```

### Bước 2: Khởi chạy Backend API (Web.Host)
```powershell
dotnet run --project aspnet-core\src\DocumentFlow.Web.Host\DocumentFlow.Web.Host.csproj
```
- **Swagger API UI**: `https://localhost:44311/swagger`
- **SignalR Hub**: `https://localhost:44311/signalr`

### Bước 3: Khởi chạy Frontend (React SPA)
Mở một terminal mới:
```powershell
cd frontend
npm install
npm run dev
```
- **Web App URL**: `http://localhost:3000`

---

## 3. Lệnh kiểm thử & Build

| Mục đích | Lệnh thực thi | Ghi chú |
|---|---|---|
| **Build Backend** | `dotnet build aspnet-core\DocumentFlow.sln` | Dừng `Web.Host` trước khi build |
| **Chạy Unit Test Backend** | `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj` | 10/10 test pass (xUnit + Shouldly) |
| **Cập nhật DB Migration** | `dotnet ef database update -p aspnet-core\src\DocumentFlow.EntityFrameworkCore -s aspnet-core\src\DocumentFlow.Web.Host` | Cập nhật schema không seed |
| **Build Frontend** | `cd frontend && npm run build` | TypeScript + Vite production build |
| **Chạy E2E Test Playwright** | `cd frontend && npm run test:e2e` | 23/23 test pass (Headless) |
| **Chạy E2E UI Mode** | `cd frontend && npm run test:e2e:ui` | Trực quan hóa tương tác trình duyệt |

---

## 4. Tài khoản kiểm thử mặc định

Sau khi chạy Migrator, hệ thống có sẵn các tài khoản mặc định:

| Người dùng | Tên đăng nhập | Mật khẩu | Vai trò / Ghi chú |
|---|---|---|---|
| **Host Admin** | `admin` | `123qwe` | Quản trị cao nhất toàn hệ thống (Host) |
| **Tenant Default Admin** | `admin` *(Tenant: Default)* | `123qwe` | Quản trị viên của tenant Default |

---

## 5. Tài liệu kiến trúc & Quy chuẩn dự án

- [AGENTS.md](AGENTS.md): Bản quy tắc chuẩn hóa kiến trúc, lệnh cấm và quy trình làm việc với Agent AI.
- [docs/conventions.md](docs/conventions.md): Quy chuẩn viết code kèm mã nguồn mẫu hoàn chỉnh (`Delegation`).
- [docs/domain-glossary.md](docs/domain-glossary.md): Từ điển đối chiếu 29 thuật ngữ nghiệp vụ tiếng Việt - tiếng Anh trong code.
- [docs/assumptions.md](docs/assumptions.md): Danh mục giả định kiến trúc và nghiệp vụ (A1–A15).
- [docs/decisions/](docs/decisions/): Các Architecture Decision Record (0001–0007).
- [docs/features.md](docs/features.md): Bảng theo dõi tiến độ từng tính năng dựa trên code thực tế.
- [docs/test-cases.md](docs/test-cases.md): Danh mục kịch bản kiểm thử (Unit, Integration, E2E).
- [docs/ai-usage.md](docs/ai-usage.md): Nhật ký và đánh giá hiệu quả phát triển phối hợp với AI.
