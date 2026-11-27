# Từ điển thuật ngữ nghiệp vụ — DocumentFlow

> Tất cả tên class, bảng, biến trong code dùng **tiếng Anh** theo bảng này.  
> Comment, thông báo lỗi dùng **tiếng Việt**.

| Thuật ngữ tiếng Việt | Tên trong code | Định nghĩa | Ví dụ |
|---|---|---|---|
| Hồ sơ | `Document` | Một phiếu/đơn được tạo từ loại hồ sơ, trải qua quy trình phê duyệt | Đơn đề xuất mua sắm, Phiếu xin nghỉ phép |
| Loại hồ sơ | `DocumentType` | Mẫu định nghĩa biểu mẫu + quy trình của một loại hồ sơ | "Đề xuất mua sắm", "Xin nghỉ phép" |
| Phiên bản | `TemplateVersion` | Phiên bản bất biến của biểu mẫu + quy trình; sau khi Published không thể sửa | v1, v2 của "Đề xuất mua sắm" |
| Biểu mẫu | `FormTemplate` / `FormSchema` | Danh sách các trường dữ liệu được định nghĩa trong một phiên bản | Form gồm: Tiêu đề, Số tiền, File đính kèm |
| Trường | `FormField` | Một ô nhập liệu trong biểu mẫu, có kiểu dữ liệu và ràng buộc | Trường "Số tiền" kiểu Number, bắt buộc |
| Kiểu trường | `FieldType` | Enum xác định loại dữ liệu: Text, Number, Date, Dropdown, File, Table | `FieldType.Number` |
| Quy trình | `WorkflowTemplate` / `WorkflowDefinition` | Định nghĩa luồng phê duyệt gắn với một phiên bản loại hồ sơ | Luồng: Nhân viên → Trưởng phòng → Giám đốc |
| Bước | `WorkflowStep` | Một nút trong quy trình: ai xử lý, hành động nào, điều kiện gì | Bước "Duyệt Trưởng phòng" |
| Nhánh song song | `ParallelGateway` | Bước tách luồng thành nhiều nhánh xử lý đồng thời, chờ tất cả xong mới tiếp | Pháp lý + Tài chính cùng duyệt |
| Rẽ nhánh | `ConditionalGateway` / `ExclusiveGateway` | Bước chọn một nhánh dựa trên điều kiện từ dữ liệu hồ sơ | Nếu Số tiền > 10tr → route sang Giám đốc |
| Điều kiện | `Condition` / `ConditionExpression` | Biểu thức dạng JSON AST dùng để đánh giá rẽ nhánh | `{ op: ">", left: "amount", right: 10000000 }` |
| Người xử lý | `Assignee` / `StepAssignee` | Người/nhóm/phòng ban được giao xử lý một bước trong quy trình | User cụ thể, Role "Trưởng phòng", OU "Phòng Kế toán" |
| Phê duyệt | `Approve` / `ApproveAction` | Hành động đồng ý cho hồ sơ chuyển bước tiếp | Trưởng phòng bấm "Duyệt" |
| Trả lại | `Return` / `SendBack` | Hành động yêu cầu bước trước chỉnh sửa lại | Trưởng phòng trả lại cho nhân viên bổ sung hồ sơ |
| Từ chối | `Reject` | Hành động kết thúc quy trình với kết quả không phê duyệt | Giám đốc từ chối đề xuất mua sắm |
| Ủy quyền | `Delegation` | Cho phép người dùng A thực hiện thay người dùng B trong khoảng thời gian xác định | Giám đốc ủy quyền Phó Giám đốc trong thời gian công tác |
| Phòng ban | `OrganizationUnit` (ABP) | Đơn vị tổ chức theo mô hình cây nhiều cấp | Công ty > Phòng Kỹ thuật > Tổ Frontend |
| Vai trò | `Role` (ABP) | Nhóm quyền hệ thống được gán cho người dùng | "Admin", "Manager", "Staff" |
| Phân quyền | `Permission` | Quyền thực hiện một thao tác cụ thể | `DocumentFlow.Documents.Manage` |
| Phạm vi dữ liệu | `DataScope` | Tập hợp hồ sơ mà người dùng được phép xem theo vai trò + phòng ban | Staff chỉ thấy hồ sơ của mình; Manager thấy cả phòng |
| Vòng xử lý | `ProcessingRound` | Lần xử lý một bước trong quy trình (khi bị trả lại và gửi lại sẽ tạo vòng mới) | Vòng 1: gửi → trả lại; Vòng 2: gửi lại → duyệt |
| Token quy trình | `WorkflowToken` | Đối tượng theo dõi vị trí thực thi hiện tại trong quy trình (giống token Petri net) | Token đang ở bước "Duyệt Trưởng phòng" |
| Lịch sử | `DocumentHistory` / `AuditLog` | Bản ghi các hành động đã thực hiện trên hồ sơ theo thứ tự thời gian | "2024-01-15 10:30 — Trần Văn A đã duyệt" |
| File đính kèm | `Attachment` | Tệp tin đính kèm vào hồ sơ | PDF hợp đồng, hình ảnh hoá đơn |
| Dữ liệu hồ sơ | `DocumentData` / `FormData` | Giá trị các trường biểu mẫu được lưu dạng JSON | `{ "title": "Mua máy tính", "amount": 15000000 }` |
| Trạng thái hồ sơ | `DocumentStatus` | Enum trạng thái hiện tại: Draft, Submitted, InProgress, Approved, Rejected, Returned | `DocumentStatus.InProgress` |
| Trạng thái bước | `StepStatus` | Enum trạng thái của một bước xử lý: Pending, Active, Completed, Skipped | `StepStatus.Active` |
| Thông báo | `Notification` | Tin nhắn real-time gửi đến người dùng qua SignalR | "Bạn có hồ sơ cần xử lý" |
| Người thuê | `Tenant` (ABP) | Doanh nghiệp sử dụng hệ thống trong mô hình multi-tenant | Công ty ABC, Công ty XYZ |
| Idempotency Key | `IdempotencyKey` | Khóa duy nhất trong header HTTP để chống xử lý trùng lặp | UUID trong header `Idempotency-Key` |
| Row Version | `RowVersion` | Trường `timestamp`/`rowversion` trong SQL Server dùng cho optimistic concurrency | `[Timestamp] public byte[] RowVersion { get; private set; }` |
