# DocumentFlow.Web.Tests

Project kiểm thử tích hợp cho tầng Controller và Web pipeline của template ABP.

- **Chứa:** Controller integration tests sử dụng `Abp.AspNetCore.TestBase`.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Reference `DocumentFlow.Web.Mvc`, `DocumentFlow.Tests`.
  - **KHÔNG ĐƯỢC:** Không chứa production code.
- **Thư mục con:**
  - `Controllers/`: Test phản hồi các controller Web (`HomeController_Tests.cs`).
  - `Startup.cs`: Cấu hình pipeline test web giả lập.
- **Lưu ý:** Các kịch bản kiểm thử End-to-End thực tế của hệ thống được thực hiện bằng Playwright trong thư mục `frontend/e2e/`.
- **Quy ước:** Xem thêm tại [docs/conventions.md](../../../docs/conventions.md).
