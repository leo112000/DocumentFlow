# DocumentFlow — Thiết kế Cơ sở dữ liệu

> Nền tảng: **ASP.NET Boilerplate (Module Zero)** + EF Core + SQL Server.  
> CSDL = **bảng có sẵn của ABP** (tiền tố `Abp`) + **bảng nghiệp vụ DocumentFlow**.  
> Script tham khảo: [database/DocumentFlow_CustomTables.sql](../database/DocumentFlow_CustomTables.sql). Khi code thật, tạo bằng **EF Core Code-First + Migration** (`DocumentFlowDbContext`); script SQL dùng để review, đối chiếu và chạy kiểm thử nâng cao.

---

## 1. Tổng quan: tái sử dụng ABP ở đâu, tự xây ở đâu

| Nhu cầu đề bài | Dùng bảng ABP có sẵn | Bảng tự xây |
|---|---|---|
| Người dùng | `AbpUsers` | — |
| Phòng ban cây nhiều cấp | `AbpOrganizationUnits` (ParentId + Code `00001.00002`) | — |
| User thuộc nhiều phòng ban | `AbpUserOrganizationUnits` | — |
| Vai trò, user nhiều vai trò | `AbpRoles`, `AbpUserRoles` | — |
| Vai trò gắn với phòng ban | `AbpOrganizationUnitRoles` | — |
| Phân quyền chức năng | `AbpPermissions` | — |
| Phân quyền dữ liệu (row-level) | — | Lọc trong code bằng `Documents.CreatorOuId` + OU Code |
| Biểu mẫu & quy trình có phiên bản | — | `DocumentTemplates`, `TemplateVersions` |
| Hồ sơ | — | `Documents`, `DocumentFieldValues`, `DocumentAttachments`, `DocumentNumberSequences` |
| Thực thi quy trình | — | `WorkflowInstances`, `ExecutionTokens`, `WorkflowTasks`, `WorkflowTaskAssignees` |
| Lịch sử xử lý hồ sơ (nghiệp vụ) | — | `DocumentHistories` (append-only) |
| Lịch sử thao tác quản trị | `AbpAuditLogs`, `AbpEntityChangeSets`... | — |
| Thông báo | `AbpNotifications`... + SignalR `/signalr` | — |
| Ủy quyền | — | `Delegations` |
| Chống gửi trùng | — | `IdempotencyRecords` |
| Cấu hình hệ thống | `AbpSettings` | — |

---

## 2. Quy ước

| Quy ước | Giá trị |
|---|---|
| Khóa bảng ABP | `AbpUsers.Id` **bigint**, `AbpRoles.Id` **int**, `AbpOrganizationUnits.Id` **bigint** |
| Khóa bảng nghiệp vụ | `uniqueidentifier`, sinh bằng `SequentialGuidGenerator.Instance.Create()` của ABP (tránh phân mảnh index, không lộ số lượng hồ sơ qua URL). Bảng log/phụ dùng `bigint IDENTITY` |
| Cột audit (`FullAuditedEntity`) | `CreationTime, CreatorUserId, LastModificationTime, LastModifierUserId, IsDeleted, DeleterUserId, DeletionTime` |
| Soft delete | Bảng cấu hình và hồ sơ nháp. **Không** soft delete bảng lịch sử, task |
| Multi-tenancy | `IMayHaveTenant` (hỗ trợ cả Single-tenant mặc định lẫn SaaS) |
| Enum | Lưu `tinyint`, định nghĩa trong `DocumentFlow.Core` |
| JSON | `nvarchar(max)` + `CHECK (ISJSON(...) = 1)` |
| Concurrency | Cột `RowVersion rowversion` → EF `.IsRowVersion()` |
| Thời gian | `datetime2`, lưu theo `Clock.Provider` của ABP (UTC) |

---

## 3. Danh sách bảng nghiệp vụ

1. `DocumentTemplates`: Định nghĩa loại hồ sơ (Mã, Tên, Mô tả, Bản đang phát hành).
2. `TemplateVersions`: Phiên bản FormSchema + WorkflowDefinition (Draft/Published/Archived), bất biến sau publish.
3. `DocumentNumberSequences`: Sinh số hiệu hồ sơ an toàn đồng thời (`UPDLOCK, HOLDLOCK`).
4. `Documents`: Hồ sơ chính (Dữ liệu JSON, Trạng thái, Phiên bản, Người tạo, Phòng ban).
5. `DocumentFieldValues`: Bốc các trường `indexed = true` ra để query nhanh (Số, Ngày, Text).
6. `DocumentAttachments`: File đính kèm lưu disk/blob, DB lưu metadata.
7. `Delegations`: Ủy quyền xử lý hồ sơ giữa 2 người dùng.
8. `WorkflowInstances`: Một vòng xử lý (RoundNo tăng dần khi gửi lại sau khi bị trả).
9. `ExecutionTokens`: Vị trí thực thi trong đồ thị quy trình (hỗ trợ rẽ nhánh, song song).
10. `WorkflowTasks`: Việc được giao tại từng bước phê duyệt.
11. `WorkflowTaskAssignees`: Người được giao xử lý (User, Người nhận ủy quyền).
12. `DocumentHistories`: Lịch sử xử lý bất biến (Append-only).
13. `IdempotencyRecords`: Lưu kết quả request theo `Idempotency-Key` để chống gửi trùng.
