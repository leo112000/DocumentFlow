# DocumentFlow.Core

Tầng Domain Core chứa các quy tắc nghiệp vụ cốt lõi, entity và logic tiến trình không phụ thuộc vào hạ tầng.

- **Chứa:** Entity, Enum, Domain Service, Value Object, Permissions, Localization XML, và engine quy trình xử lý.
- **Quy tắc Reference:**
  - **ĐƯỢC:** Không reference project nào trong solution (đứng ở đáy kiến trúc Clean Architecture).
  - **KHÔNG ĐƯỢC:** Tuyệt đối không reference `Application`, `EntityFrameworkCore`, `Web.*`, `Migrator`.
- **Cảnh báo Workflows/Engine:** Thư mục `Workflows/Engine/` (`WorkflowEngine`, `ConditionEvaluator`, `WorkflowDefinitionValidator`) phải hoàn toàn **pure**: không reference EF Core, không inject `IRepository` hay `DbContext`, chỉ nhận tham số và trả về kết quả không có side-effect.
- **Thư mục con:**
  - `Authorization/`: Quản lý Users, Roles, Permissions, LoginManager.
  - `Configuration/`: Cài đặt hệ thống cấp domain.
  - `Delegations/`: Nghiệp vụ ủy quyền xử lý hồ sơ.
  - `Localization/`: Source XML đa ngôn ngữ (`vi`, `en`).
  - `Workflows/Engine/`: Pure workflow execution engine & AST condition evaluator.
- **File mẫu:** Xem `Delegations/Delegation.cs` theo hướng dẫn tại [docs/conventions.md](../../../docs/conventions.md#1-entity-mau-delegationcs).
