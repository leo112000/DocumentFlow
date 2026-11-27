# DocumentFlow.Application

Tầng Use Case / Application Service điều phối luồng xử lý dữ liệu và thực thi nghiệp vụ cho người dùng.

- **Chứa:** Application Services, DTO, Data Scope filtering, AutoMapper Profiles, và Input Validation.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Chỉ reference `DocumentFlow.Core`.
  - **KHÔNG ĐƯỢC:** Không reference `EntityFrameworkCore`, `Web.Core`, `Web.Host`, `Web.Mvc`, `Migrator`. Không chứa `DbContext` hay mã SQL thô.
- **Thư mục con:**
  - `Services/Authorization/`, `Services/Roles/`, `Services/Users/`: Quản lý tài khoản, người dùng, vai trò theo chuẩn ABP.
  - `Services/Delegations/`: DTO, Mapper, AppService cho nghiệp vụ ủy quyền.
  - `Services/Documents/`: DTO, nghiệp vụ hồ sơ và `DocumentDataScope.cs`.
  - `Services/Templates/`: DTO, `FormSchemaValidator`, `DocumentTemplateAppService`.
  - `Services/MultiTenancy/`, `Services/OrganizationUnits/`: Nghiệp vụ thuê bao và cơ cấu tổ chức hình cây.
- **File mẫu:** Xem `Services/Delegations/DelegationAppService.cs` theo [docs/conventions.md](../../../docs/conventions.md#3-appservice-mau-delegationappservicecs).
