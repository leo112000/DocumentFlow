# DocumentFlow.Web.Core

Tầng chia sẻ các cấu hình Web, Authentication và Controller cơ bản giữa các Host.

- **Chứa:** `TokenAuthController`, cấu hình JWT Bearer, SignalR Hub integration, và `DocumentFlowWebCoreModule`.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Reference `DocumentFlow.Application`, `DocumentFlow.EntityFrameworkCore`.
  - **KHÔNG ĐƯỢC:** Không reference `DocumentFlow.Web.Host`, `DocumentFlow.Web.Mvc`. Không chứa logic nghiệp vụ thuần túy hay truy cập trực tiếp `DbContext`.
- **Thư mục con:**
  - `Authentication/`: Cấu hình JWT Bearer middleware và TokenAuth.
  - `Controllers/`: Controller cho xác thực token (`TokenAuthController`) và base controller.
  - `Identity/`: Xử lý External login providers.
  - `Models/`: DTO/ViewModel phục vụ endpoint xác thực tài khoản.
- **Quy ước:** Xem quy chuẩn chung tại [docs/conventions.md](../../../docs/conventions.md).
