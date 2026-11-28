# Kịch bản kiểm thử — DocumentFlow

> Cập nhật trạng thái sau mỗi sprint.  
> Mã: `TC-[tầng]-[số]` — U=Unit, I=Integration, E=E2E  
> Trạng thái: **Pass** | **Fail** | **Chưa viết** | **Bỏ qua**

---

## Unit Tests — Domain Entity

| Mã | Chức năng | Tiền điều kiện | Bước | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| TC-U-01 | Delegation: invariant From ≠ To | — | Tạo Delegation với `fromUserId == toUserId` | Ném `UserFriendlyException` | **Pass** |
| TC-U-02 | Delegation: invariant EndDate > StartDate | — | Tạo với `EndDate <= StartDate` | Ném `UserFriendlyException` | **Pass** |
| TC-U-03 | Delegation: constructor hợp lệ | — | Tạo đúng tham số | Object tạo thành công, `IsActive=true` | **Pass** |
| TC-U-04 | Delegation.Deactivate() | Delegation đang active | Gọi `Deactivate()` | `IsActive = false` | **Pass** |
| TC-U-05 | Delegation.IsEffectiveAt() — trong khoảng | Delegation StartDate=hôm qua, EndDate=ngày mai | `IsEffectiveAt(DateTime.Now)` | `true` | **Pass** |
| TC-U-06 | Delegation.IsEffectiveAt() — ngoài khoảng | Delegation hết hạn hôm qua | `IsEffectiveAt(DateTime.Now)` | `false` | **Pass** |
| TC-U-07 | WorkflowEngine: bước tuần tự đơn giản | WorkflowDefinition 2 bước | Approve bước 1 | Token chuyển sang bước 2 | **Chưa viết** |
| TC-U-08 | WorkflowEngine: điều kiện rẽ nhánh đúng | Gateway với condition `amount > 10M` | FormData `amount=15M` | Route sang nhánh đúng | **Chưa viết** |
| TC-U-09 | WorkflowEngine: điều kiện rẽ nhánh sai | Gateway với condition `amount > 10M` | FormData `amount=5M` | Route sang nhánh còn lại | **Chưa viết** |
| TC-U-10 | WorkflowEngine: parallel gateway fork | Gateway parallel 2 nhánh | Approve bước trước | Tạo 2 token song song | **Chưa viết** |
| TC-U-11 | WorkflowEngine: parallel gateway join | 2 token song song | Approve cả 2 nhánh | Token hợp nhất, chuyển bước tiếp | **Chưa viết** |
| TC-U-12 | ConditionEvaluator: op `>` | — | `{ op: ">", left: {field:"amount"}, right: {const:10} }` với `amount=15` | `true` | **Chưa viết** |
| TC-U-13 | ConditionEvaluator: op `and` | — | Hai điều kiện đều đúng | `true` | **Chưa viết** |
| TC-U-14 | ConditionEvaluator: field không tồn tại | — | Field trong condition không có trong FormData | Ném lỗi hoặc trả `false` (theo thiết kế) | **Chưa viết** |
| TC-U-15 | TemplateVersion: publish → bất biến | TemplateVersion Published | Cố sửa `FieldsJson` | Ném exception | **Chưa viết** |

---

## Unit Tests — AppService

| Mã | Chức năng | Tiền điều kiện | Bước | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| TC-U-20 | DelegationAppService.GetListAsync — chỉ thấy delegation của mình | User A không có ManageAll | Gọi GetList | Chỉ trả delegation liên quan User A | **Pass** |
| TC-U-21 | DelegationAppService.GetListAsync — ManageAll thấy tất cả | User có quyền ManageAll | Gọi GetList | Trả tất cả delegation | **Pass** |
| TC-U-22 | DelegationAppService.CreateAsync — hợp lệ | User đã đăng nhập | Tạo delegation hợp lệ | Tạo thành công, trả DTO | **Pass** |
| TC-U-23 | DelegationAppService.DeactivateAsync | Delegation đang active | Gọi Deactivate | `IsActive = false` | **Pass** |
| TC-U-24 | UserAppService.GetListAsync — phân trang | 20 user trong DB | `SkipCount=0, MaxResultCount=10` | 10 user đầu, `TotalCount=20` | **Chưa viết** |
| TC-U-25 | DocumentAppService.GetListAsync — DataScope | Staff user | Gọi GetList | Chỉ thấy hồ sơ của mình | **Chưa viết** |
| TC-U-26 | DocumentAppService — thiếu permission | User không có quyền | Gọi CreateAsync | HTTP 403 / `AbpAuthorizationException` | **Chưa viết** |

---

## Integration Tests — SQL Server thật

> **Lưu ý:** `DocumentFlow.IntegrationTests` **chưa được tạo**. Cần tạo project trước khi viết các test này.  
> Dùng LocalDB hoặc Testcontainers (SQL Server).

| Mã | Chức năng | Tiền điều kiện | Bước | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| TC-I-01 | Concurrency: hai người duyệt cùng lúc | 1 Document `InProgress` | Approve đồng thời từ 2 thread với cùng `RowVersion` | Một thành công; một ném `DbUpdateConcurrencyException` → HTTP 409 | **Chưa viết** |
| TC-I-02 | Idempotency: gửi trùng request | 1 Document, 1 Idempotency-Key | Gọi Submit 2 lần cùng key | Lần 2 trả response cached, không xử lý lại | **Chưa viết** |
| TC-I-03 | Unique index: không trùng Idempotency-Key | Bảng IdempotencyKeys | Insert 2 bản ghi cùng key | Lần 2 bị unique constraint violation | **Chưa viết** |
| TC-I-04 | RowVersion tự tăng sau update | Document được approve | Load lại Document sau update | `RowVersion` khác lần đầu | **Chưa viết** |
| TC-I-05 | Transaction rollback khi lỗi giữa chừng | WorkflowEngine ném lỗi sau khi update Document | Gọi Approve | Document không thay đổi; transaction rolled back | **Chưa viết** |
| TC-I-06 | Filtered index: Delegation active unique per pair | 2 Delegation active cùng fromUser-toUser | Insert bản thứ 2 | Unique constraint violation | **Chưa viết** |

---

## E2E Tests — Playwright

| Mã | Chức năng | Tiền điều kiện | Bước | Kết quả mong đợi | Trạng thái |
|---|---|---|---|---|---|
| TC-E-01 | Đăng nhập thành công | Server chạy | Nhập admin/123qwe → Submit | Chuyển tới Dashboard | **Pass** |
| TC-E-02 | Tạo người dùng mới | Đăng nhập admin | Điền form → Save | User xuất hiện trong danh sách | **Pass** |
| TC-E-03 | Sửa thông tin người dùng | User tồn tại | Edit → thay tên → Save | Tên mới hiển thị | **Pass** |
| TC-E-04 | Xoá người dùng | User tồn tại | Delete → Confirm | User biến mất khỏi danh sách | **Pass** |
| TC-E-05 | Kích hoạt / Vô hiệu hoá người dùng | User tồn tại | Toggle Active | Trạng thái thay đổi | **Pass** |
| TC-E-06 | Đổi mật khẩu | Đăng nhập | Nhập mật khẩu cũ + mới + xác nhận → Save | Thông báo thành công | **Pass** |
| TC-E-07 | Admin reset mật khẩu | User tồn tại | Reset Password → nhập mật khẩu mới | Thành công | **Pass** |
| TC-E-08 | Tạo vai trò | Đăng nhập admin | Tạo role với tên mới → Save | Role xuất hiện trong danh sách | **Pass** |
| TC-E-09 | Sửa / Xoá vai trò | Role tồn tại | Edit/Delete | Phản ánh thay đổi | **Pass** |
| TC-E-10 | Tạo tenant | Đăng nhập host admin | Tạo tenant mới → Save | Tenant xuất hiện | **Pass** |
| TC-E-11 | Sửa / Xoá tenant | Tenant tồn tại | Edit/Delete | Phản ánh thay đổi | **Pass** |
| TC-E-12 | Tạo phòng ban gốc | Đăng nhập admin | Tạo OU root | OU xuất hiện trong cây | **Pass** |
| TC-E-13 | Tạo phòng ban con | OU gốc tồn tại | Chọn gốc → Thêm con | OU con xuất hiện dưới gốc | **Pass** |
| TC-E-14 | Thêm thành viên vào phòng ban | OU và user tồn tại | Chọn OU → tab Members → Thêm | User xuất hiện trong tab | **Pass** |
| TC-E-15 | Thêm vai trò vào phòng ban | OU và role tồn tại | Chọn OU → tab Roles → Thêm | Role xuất hiện trong tab | **Pass** |
| TC-E-16 | Di chuyển phòng ban | OU con tồn tại | Move → chọn cha mới | OU xuất hiện dưới cha mới | **Pass** |
| TC-E-17 | Xoá phòng ban | OU tồn tại | Delete → Confirm | OU biến mất khỏi cây | **Pass** |
| TC-E-18 | Tạo hồ sơ | Server chạy, đăng nhập | Chọn loại hồ sơ → điền form → Lưu nháp | Hồ sơ trạng thái Draft | **Pass** |
| TC-E-19 | Gửi hồ sơ | Hồ sơ Draft | Submit | Trạng thái chuyển InProgress; người xử lý nhận nhiệm vụ | **Pass** |
| TC-E-20 | Phê duyệt hồ sơ | Hồ sơ InProgress, đăng nhập approver | Approve | Chuyển bước tiếp hoặc Approved | **Pass** |
| TC-E-21 | Trả lại hồ sơ | Hồ sơ InProgress | Return + ghi chú | Trạng thái Returned; người tạo nhận thông báo | **Pass** |
| TC-E-22 | Từ chối hồ sơ | Hồ sơ InProgress | Reject + ghi chú | Trạng thái Rejected; kết thúc quy trình | **Pass** |
| TC-E-23 | Xuất Excel danh sách hồ sơ | Trang hồ sơ | Bấm Xuất Excel | Tải về file `.xlsx` thành công | **Pass** |
| TC-E-24 | Real-time thông báo SignalR | 2 tab mở | Tab 1 submit hồ sơ | Tab 2 (approver) nhận thông báo tức thì | **Chưa viết** |
