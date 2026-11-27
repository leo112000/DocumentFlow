# DocumentFlow.Web.Host

Project thực thi chính của API Backend, khởi chạy máy chủ Kestrel và cung cấp REST API/SignalR.

- **Chứa:** `Program.cs`, `Startup.cs`, cấu hình `appsettings*.json`, cấu hình CORS, Swagger (Swashbuckle), và endpoint `/signalr`.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Chỉ reference `DocumentFlow.Web.Core` (và kế thừa gián tiếp Application, Core, EFCore).
  - **KHÔNG ĐƯỢC:** Không chứa trực tiếp Entity, AppService logic hay cấu hình DbContext.
- **Thư mục con:**
  - `Controllers/`: Controller khởi tạo hoặc anti-forgery nếu cần.
  - `Startup/`: Lớp cấu hình `Startup.cs`, `AuthConfigurer.cs`, Module của Web Host.
  - `wwwroot/`: Tài nguyên tĩnh phục vụ Swagger hoặc trang home mặc định.
- **Cách chạy:** `dotnet run --project aspnet-core\src\DocumentFlow.Web.Host\DocumentFlow.Web.Host.csproj`.
- **Quy ước:** Tuân thủ quy chuẩn bảo mật và API tại [docs/conventions.md](../../../docs/conventions.md).
