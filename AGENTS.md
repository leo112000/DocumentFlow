# AGENTS.md — DocumentFlow

## 1. Giới thiệu dự án
DocumentFlow là hệ thống quản lý hồ sơ và quy trình phê duyệt động cho doanh nghiệp. Quản trị viên tự cấu hình biểu mẫu, quy trình phê duyệt và phân quyền mà không cần sửa mã nguồn.

Thiết kế chi tiết: [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) · ERD & mô tả bảng: [docs/database.md](docs/database.md) · DDL tham khảo: [database/DocumentFlow_CustomTables.sql](database/DocumentFlow_CustomTables.sql).

**Đọc `docs/database.md` trước khi tạo hoặc sửa bất kỳ entity nào.**

## 2. Tech Stack
- **Backend**: ASP.NET Core **.NET 9.0** (`net9.0`), **ASP.NET Boilerplate (ABP) 10.2.0** (`Abp.ZeroCore.EntityFrameworkCore`), Entity Framework Core **9.0.5** + SQL Server (`DocumentFlowDb`), SignalR, AutoMapper, Swashbuckle `8.1.2`.
- **Frontend** (`frontend/`): React 18 + Vite + TypeScript + Ant Design v5 + Tailwind CSS + Zustand.
  - Tailwind chỉ dùng cho layout/spacing; không override style component antd.
  - Zustand chỉ giữ state phía client (auth, UI). Dữ liệu lấy từ API không lưu vào Zustand.
- **Testing**:
  - Unit/Application: xUnit `2.9.3` + Shouldly `4.3.0` + NSubstitute `5.3.0` + EF Core InMemory `9.0.5` (`DocumentFlow.Tests`).
  - Integration với SQL Server thật: `DocumentFlow.IntegrationTests` *(cần tạo)* — **bắt buộc** cho concurrency, idempotency, unique index, versioning. InMemory không hỗ trợ `rowversion`, transaction, filtered index, trigger, `CHECK`.
  - E2E: Playwright `@playwright/test` (`frontend/e2e/`).

## 3. Cấu trúc thư mục (chứa gì / không được chứa gì)
| Thư mục | Chứa | Không được chứa |
|---|---|---|
| `aspnet-core/src/DocumentFlow.Core/` | Entity, Enum, Domain Service, `Workflows/Engine` (`WorkflowEngine`, `ConditionEvaluator`, `WorkflowDefinitionValidator`), `PermissionNames`, Localization | `DbContext`, DTO, Controller. Riêng `Workflows/Engine` không reference EF Core, không inject `IRepository` |
| `aspnet-core/src/DocumentFlow.Application/` | AppService, DTO, AutoMapper Profile, Validation, `Documents/DocumentDataScope.cs` | Controller, logic UI, SQL thô |
| `aspnet-core/src/DocumentFlow.EntityFrameworkCore/` | `DocumentFlowDbContext`, `IEntityTypeConfiguration`, Migrations, Seed | Logic nghiệp vụ, AppService |
| `aspnet-core/src/DocumentFlow.Migrator/` | Console chạy migration + seed | API endpoint, UI |
| `aspnet-core/src/DocumentFlow.Web.Core/` | `TokenAuthController`, JWT, SignalR wiring, Web Module | Logic nghiệp vụ, `DbContext` |
| `aspnet-core/src/DocumentFlow.Web.Host/` | `Startup.cs`, `appsettings*.json`, Swagger, `/signalr` | Entity, AppService |
| `aspnet-core/src/DocumentFlow.Web.Mvc/` | Template MVC cũ của ABP | **KHÔNG sửa, KHÔNG thêm code** (sẽ gỡ khỏi solution) |
| `aspnet-core/test/DocumentFlow.Tests/` | Unit & Application test (`Abp.TestBase` + InMemory) | Phụ thuộc HTTP server thật |
| `aspnet-core/test/DocumentFlow.Web.Tests/` | Web/Controller integration test (`Abp.AspNetCore.TestBase`) | Production code |
| `aspnet-core/test/DocumentFlow.IntegrationTests/` *(cần tạo)* | Test với SQL Server thật (LocalDB/Testcontainers) | Mock DB |
| `frontend/` | SPA React, `e2e/` Playwright | Logic phân quyền thay backend (FE chỉ ẩn/hiện; backend luôn kiểm tra lại) |

## 4. Lệnh thực thi
| Việc | Lệnh | Ghi chú |
|---|---|---|
| Build backend | `dotnet build aspnet-core\DocumentFlow.sln` | Dừng `Web.Host` trước để tránh khóa DLL |
| Test backend | `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj` | Toàn solution: `dotnet test aspnet-core\DocumentFlow.sln` |
| Tạo DB + seed | `dotnet run --project aspnet-core\src\DocumentFlow.Migrator\DocumentFlow.Migrator.csproj` | **Ưu tiên lệnh này** (có seed tài khoản test) |
| Cập nhật DB (không seed) | `dotnet ef database update -p aspnet-core\src\DocumentFlow.EntityFrameworkCore -s aspnet-core\src\DocumentFlow.Web.Host` | |
| Chạy API | `dotnet run --project aspnet-core\src\DocumentFlow.Web.Host\DocumentFlow.Web.Host.csproj` | |
| Chạy FE | `cd frontend && npm run dev` | |
| Build FE | `cd frontend && npm run build` | |
| E2E | `cd frontend && npm run test:e2e` | UI mode: `npm run test:e2e:ui` |

**Địa chỉ:** API `https://localhost:<PORT_API>` · Swagger `/swagger` · Đăng nhập `POST /api/TokenAuth/Authenticate` · SignalR `/signalr` · FE `http://localhost:<PORT_FE>`

**Tài khoản test:** xem mục "Dữ liệu mẫu & tài khoản test" trong `docs/PROJECT_GUIDE.md`.

## 5. Quy tắc bắt buộc
1. Entity dùng `private` setter; mọi thay đổi trạng thái đi qua method nghiệp vụ của entity hoặc domain service.
2. Không trả entity ra API — chỉ trả DTO đã map.
3. Mọi truy vấn `Document` (list, detail, thống kê, export) phải đi qua `ApplyDataScope()` tại `DocumentFlow.Application/Documents/DocumentDataScope.cs`. Không tự viết lại điều kiện lọc ở nơi khác. Detail không thuộc phạm vi → trả 404.
4. Mọi chuyển trạng thái hồ sơ phải đi qua `WorkflowEngine`. Không có API hay code nào set `Status` trực tiếp. `WorkflowEngine` là pure domain: không dùng EF, `DbContext`, `IRepository`.
5. `TemplateVersion` đã `Published` là bất biến; muốn sửa phải clone thành bản `Draft` mới.
6. Không hard-code quy trình mẫu (mua sắm, ngưỡng 10tr/100tr...) trong code C#/TS; chỉ có trong seed data hoặc cấu hình qua UI.
7. List API dùng offset paging (`SkipCount` / `MaxResultCount <= 100`), sort theo whitelist cột, projection sang DTO + `AsNoTracking()`.
8. Thao tác duyệt/gửi dùng `RowVersion` + header `Idempotency-Key` để chống xử lý trùng. Lỗi concurrency → HTTP 409.
9. Code mới phải có test tương ứng; luôn chạy `dotnet test` pass trước khi báo hoàn thành.
10. Không tự tạo migration và không sửa file trong `Migrations/` đã tồn tại.
11. Không commit secret hay connection string thật; chỉ sửa `appsettings.Development.json` cục bộ.
12. Không sửa code gốc của template ABP (TokenAuth, Users, Roles, OrganizationUnits) trừ khi task yêu cầu rõ; mở rộng bằng class mới.
13. Tên class, biến, bảng bằng tiếng Anh theo `docs/domain-glossary.md`; comment và thông báo lỗi cho người dùng bằng tiếng Việt.
14. Khóa ngoại tới bảng ABP đúng kiểu: `AbpUsers.Id` = `long`, `AbpOrganizationUnits.Id` = `long`, `AbpRoles.Id` = `int`.

## 6. Cách làm việc
1. Trước khi code: đọc các file liên quan, nêu kế hoạch ngắn (file nào tạo/sửa, test gì). Task chạm từ 3 layer trở lên hoặc đổi schema → chờ xác nhận kế hoạch.
2. Làm từng bước nhỏ; mỗi bước build + test pass rồi mới sang bước tiếp.
3. Cần đổi schema → sửa entity + configuration, rồi **dừng lại** và báo để người dùng tự tạo migration.
4. Không chắc nghiệp vụ → hỏi, hoặc ghi giả định vào `docs/assumptions.md`. Không tự đoán rồi im lặng.
5. Thấy mâu thuẫn giữa tài liệu và code → báo, không tự chọn một bên.
6. Code mới làm theo file mẫu trong `docs/conventions.md`.
7. Xong việc: tóm tắt file đã đổi, test đã chạy, việc còn dang dở; cập nhật `docs/features.md`.

## 7. Tài liệu liên quan
- Thiết kế tổng thể: `docs/PROJECT_GUIDE.md`
- Cơ sở dữ liệu: `docs/database.md`
- Quy chuẩn & code mẫu: `docs/conventions.md`
- Thuật ngữ nghiệp vụ: `docs/domain-glossary.md`
- Giả định nghiệp vụ: `docs/assumptions.md`
- Quyết định kiến trúc: `docs/decisions/`
- Tiến độ chức năng: `docs/features.md`
- Kịch bản test: `docs/test-cases.md`
- Nhật ký dùng AI: `docs/ai-usage.md`