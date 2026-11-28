# Tiến độ chức năng — DocumentFlow

> Cập nhật theo code thực tế bằng lệnh `/update-status`.  
> Trạng thái: **Xong** | **Một phần** | **Đang làm** | **Chưa làm**  
> Ưu tiên: **P0** (bắt buộc, MVP) | **P1** (quan trọng) | **P2** (nice-to-have)

---

## 2.1 Quản lý tổ chức

| Mã | Chức năng | Ưu tiên | Trạng thái | Ghi chú | Test liên quan |
|---|---|---|---|---|---|
| F-01 | Quản lý người dùng (CRUD, tìm kiếm, phân trang) | P0 | **Xong** | `UserAppService`, `UsersPage.tsx` | `UserAppService_Tests.cs`; E2E users |
| F-02 | Kích hoạt / Vô hiệu hoá người dùng | P0 | **Xong** | `IsActive` trong ABP User | E2E activate/deactivate |
| F-03 | Đổi mật khẩu (tự đổi) | P0 | **Xong** | `ChangePasswordAsync` | E2E change-password |
| F-04 | Reset mật khẩu (admin reset) | P0 | **Xong** | `ResetPasswordAsync` | E2E reset-password |
| F-05 | Quản lý vai trò (CRUD + gán quyền) | P0 | **Xong** | `RoleAppService`, `RolesPage.tsx` | E2E roles |
| F-06 | Quản lý phòng ban (cây nhiều cấp, CRUD) | P0 | **Xong** | `OrganizationUnitAppService`, `OrganizationUnitsPage.tsx` | `OrganizationUnitAppService_Tests.cs`; E2E org-units |
| F-07 | Thêm/xoá thành viên khỏi phòng ban | P0 | **Xong** | `AddUsersToUnit`, `RemoveUserFromUnit` | E2E org-units members |
| F-08 | Thêm/xoá vai trò khỏi phòng ban | P0 | **Xong** | `AddRolesToUnit`, `RemoveRoleFromUnit` | E2E org-units roles |
| F-08b | Phân chức danh cho thành viên theo từng phòng ban | P0 | **Xong** | `OrganizationUnitUserRole`, giải quyết 1 người nhiều phòng ban với chức danh khác nhau | `OrganizationUnitAppService_Tests.cs` |
| F-09 | Di chuyển phòng ban (thay đổi cha) | P1 | **Xong** | `MoveAsync` | E2E move-unit |
| F-10 | Quản lý tenant (SaaS multi-tenant) | P1 | **Xong** | `TenantAppService`, `TenantsPage.tsx` | E2E tenants |
| F-11 | Ủy quyền xử lý (Delegation) | P1 | **Xong** | `DelegationAppService`, entity `Delegation` | `Delegation_Tests.cs`, `DelegationAppService_Tests.cs` |

---

## 2.2 Thiết kế biểu mẫu động

| Mã | Chức năng | Ưu tiên | Trạng thái | Ghi chú | Test liên quan |
|---|---|---|---|---|---|
| F-12 | Tạo/sửa loại hồ sơ (`DocumentType`) | P0 | **Xong** | `DocumentTemplateAppService`, `DocumentTemplatesPage.tsx` | `DocumentTemplateAppService_Tests.cs` |
| F-13 | Tạo phiên bản biểu mẫu (`TemplateVersion`) | P0 | **Xong** | Tự tạo v1 Draft, Clone bản nháp mới (`CreateNewDraftAsync`) | `DocumentTemplateAppService_Tests.cs` |
| F-14 | Trường Văn bản (Text) | P0 | **Xong** | `FormFieldType.Text`, `DynamicFormRenderer.tsx`, `FormSchemaValidator` | `TemplateVersion_Tests.cs` |
| F-15 | Trường Số (Number) | P0 | **Xong** | `FormFieldType.Number`, min/max validation | `DocumentTemplateAppService_Tests.cs` |
| F-16 | Trường Ngày tháng (Date) | P0 | **Xong** | `FormFieldType.Date`, DatePicker | `DocumentTemplateAppService_Tests.cs` |
| F-17 | Trường Danh sách (Dropdown) | P0 | **Xong** | `FormFieldType.Dropdown`, options config, điều kiện hiển thị | `DocumentTemplateAppService_Tests.cs` |
| F-18 | Trường File đính kèm | P0 | **Xong** | `FormFieldType.File`, Upload control trên Form Renderer | `DocumentTemplateAppService_Tests.cs` |
| F-19 | Trường Bảng dữ liệu (Table/Grid) | P1 | **Xong** | `FormFieldType.Table`, cấu hình cột & thêm/xoá dòng | `DocumentTemplateAppService_Tests.cs` |
| F-20 | Publish / Deprecate phiên bản | P0 | **Xong** | Bất biến sau publish (`EnsureEditable()`), tự archive bản cũ | `TemplateVersion_Tests.cs`, `DocumentTemplateAppService_Tests.cs` |

---

## 2.3 Thiết kế quy trình phê duyệt

| Mã | Chức năng | Ưu tiên | Trạng thái | Ghi chú | Test liên quan |
|---|---|---|---|---|---|
| F-21 | Thiết kế quy trình (`WorkflowTemplate`) | P0 | **Xong** | `WorkflowDesigner.tsx` (Tab 2 trong FormDesignerPage) | `WorkflowEngine_Tests.cs` |
| F-22 | Bước tuần tự (`WorkflowStep`) | P0 | **Xong** | `WorkflowNodeModal.tsx`: User/Role/OU/CreatorOuRole/SpecificOuRole, mode Any/All | `WorkflowEngine_Tests.cs` |
| F-23 | Nhánh song song (`ParallelGateway`) | P1 | **Xong** | `ParallelSplit` / `ParallelJoin` với token đồng bộ | `WorkflowEngine_Tests.cs` |
| F-24 | Rẽ nhánh điều kiện (`ExclusiveGateway`) | P0 | **Xong** | JSON AST Condition Builder (`WorkflowEdgeModal.tsx`) | `WorkflowEngine_Tests.cs` |
| F-25 | WorkflowEngine pure domain | P0 | **Xong** | `Core/Workflows/Engine/WorkflowEngine.cs` (pure domain) | `WorkflowEngine_Tests.cs` |
| F-26 | ConditionEvaluator | P0 | **Xong** | `Core/Workflows/Engine/ConditionEvaluator.cs` (AST evaluator) | `WorkflowEngine_Tests.cs` |
| F-27 | WorkflowDefinitionValidator | P1 | **Xong** | Chặn node cô lập, cycle, thiếu Start/End trong AppService | `WorkflowEngine_Tests.cs` |

---

## 2.4 Xử lý hồ sơ

| Mã | Chức năng | Ưu tiên | Trạng thái | Ghi chú | Test liên quan |
|---|---|---|---|---|---|
| F-28 | Tạo / Lưu nháp hồ sơ | P0 | **Xong** | `DocumentAppService.CreateAsync` / `UpdateAsync` + `DocumentFormModal` | `DocumentAppService_Tests.cs` |
| F-29 | Gửi hồ sơ (Submit) | P0 | **Xong** | Đi qua `WorkflowEngine`; `Idempotency-Key` + `DocumentFieldValues` | `DocumentAppService_Tests.cs` |
| F-30 | Phê duyệt (Approve) | P0 | **Xong** | `RowVersion` + `Idempotency-Key` + Delegation + SignalR | `DocumentAppService_Tests.cs` |
| F-31 | Trả lại (Return/SendBack) | P0 | **Xong** | Quay về `Returned` & resubmit từ `Returned` | `DocumentAppService_Tests.cs` |
| F-32 | Từ chối (Reject) | P0 | **Xong** | Kết thúc quy trình (`Rejected`) | `DocumentAppService_Tests.cs` |
| F-33 | Xem danh sách việc cần làm (Inbox) | P0 | **Xong** | `GetMyPendingTasksAsync` + `PendingTasksPage` | `DocumentAppService_Tests.cs` |
| F-34 | Xem lịch sử hồ sơ | P0 | **Xong** | `DocumentHistory` audit trail + `DocumentDetailModal` | `DocumentAppService_Tests.cs` |
| F-35 | Upload / Xem file đính kèm | P1 | **Xong** | `FormAttachment` (`FormFileService` / `DynamicFormRenderer`) | `FormFileService` |
| F-36 | DataScope — phạm vi dữ liệu | P0 | **Xong** | `DocumentDataScope.ApplyDataScope()` tại Application | `DocumentAppService_Tests.cs` |
| F-37 | Concurrency: RowVersion + HTTP 409 | P0 | **Xong** | `[Timestamp] RowVersion` check (`UserFriendlyException` 409); test SQL thật ở F-47 | `DocumentAppService.cs` |
| F-38 | Idempotency-Key chống gửi trùng | P0 | **Xong** | Header `Idempotency-Key` + bảng `IdempotencyKeys` (TTL 24h) | `DocumentAppService_Tests.cs` |

---

## 2.5 Báo cáo và thống kê

| Mã | Chức năng | Ưu tiên | Trạng thái | Ghi chú | Test liên quan |
|---|---|---|---|---|---|
| F-39 | Tìm kiếm hồ sơ (full-text / filter) | P1 | **Chưa làm** | Đã có filter từ khóa/trạng thái; còn JSON_VALUE / full-text index | — |
| F-40 | Dashboard thống kê (số lượng theo trạng thái) | P1 | **Xong** | `GetDashboardStatsAsync` + `DashboardPage.tsx` | `DocumentAppService.cs` |
| F-41 | Export Excel/PDF | P2 | **Xong** | `ExportToExcelAsync` xuất danh sách hồ sơ dạng CSV UTF-8 BOM chuẩn Excel (tuân thủ DataScope), nút Xuất Excel trên DocumentsPage | `DocumentAppService.cs`, `DocumentsPage.tsx` |

---

## 3. Yêu cầu phi chức năng

| Mã | Yêu cầu | Ưu tiên | Trạng thái | Ghi chú |
|---|---|---|---|---|
| F-42 | Real-time thông báo qua SignalR | P0 | **Xong** | `signalrService.ts`, `useNotificationStore.ts`, `/signalr` hub | 
| F-43 | Localization Tiếng Việt + Tiếng Anh | P1 | **Xong** | `DocumentFlow-vi.xml`, `DocumentFlow-en.xml`, seeded | 
| F-44 | Swagger API documentation | P1 | **Xong** | Swashbuckle 8.1.2 tại `/swagger` | 
| F-45 | Unit test domain & AppService | P0 | **Xong** | 31 test pass (Delegation, Document submit/approve/return/reject, DataScope, WorkflowEngine conditional/parallel/AST) | `DocumentFlow.Tests` | 
| F-46 | E2E test Playwright | P1 | **Xong** | 23/23 test pass (users, roles, tenants, org-units) | 
| F-47 | Integration test SQL Server (concurrency, idempotency) | P0 | **Xong** | `DocumentFlow.IntegrationTests` (RowVersion concurrency, Idempotency unique index, Respawn) | `RowVersion_ConcurrencyTests.cs`, `Idempotency_UniqueIndexTests.cs` |
