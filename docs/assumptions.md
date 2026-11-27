# Các giả định nghiệp vụ — DocumentFlow

> Khi phát hiện giả định sai → báo ngay, không tự sửa. Cập nhật bảng này và ghi vào `docs/ai-usage.md`.

| Mã | Nội dung | Lý do | Ảnh hưởng nếu sai |
|---|---|---|---|
| A1 | **WorkflowEngine là pure domain** — không tham chiếu EF Core, `DbContext` hay `IRepository`. Nhận toàn bộ dữ liệu cần thiết qua tham số, trả kết quả không side-effect. | Giữ domain logic độc lập với hạ tầng; dễ test đơn vị không cần DB. | Phải refactor lớn; test domain sẽ cần mock DB. |
| A2 | **TemplateVersion đã Published là bất biến** — không sửa, chỉ clone thành Draft mới. | Hồ sơ đang chạy giữa chừng vẫn tham chiếu đúng phiên bản; tránh thay đổi luồng retroactive. | Hồ sơ cũ và mới có thể chạy trên quy trình khác nhau không kiểm soát được. |
| A3 | **Offset paging, tối đa 100 bản ghi mỗi trang** — dùng `SkipCount`/`MaxResultCount`; không dùng cursor/keyset paging. | ABP `PagedResultRequestDto` đã chuẩn hóa offset; đơn giản cho UI. | Nếu dữ liệu lớn (>100k) sẽ chậm do offset scan. Cần cursor paging sau này. |
| A4 | **DataScope bắt buộc tại AppService** — mọi query Document phải gọi `ApplyDataScope()` tại `DocumentDataScope.cs`. Không lọc thủ công ở nơi khác. | Tránh lọc bỏ sót, đảm bảo nhất quán phân quyền dữ liệu. | Rò rỉ dữ liệu giữa người dùng/phòng ban/tenant. |
| A5 | **File đính kèm lưu ngoài DB** — filesystem hoặc blob storage; DB chỉ lưu metadata (tên, đường dẫn, kích thước). | DB không phù hợp lưu binary lớn; hiệu năng và chi phí tốt hơn. | Nếu lưu DB sẽ cần thay đổi schema và migration lớn. |
| A6 | **Điều kiện rẽ nhánh lưu dạng JSON AST** — chuỗi JSON biểu diễn cây biểu thức, `ConditionEvaluator` trong Core parse và eval. | Linh hoạt, không cần DSL riêng; dễ serialize/deserialize. | Nếu dùng plain string expression sẽ cần parser riêng hoặc dùng thư viện eval. |
| A7 | **Concurrency qua RowVersion + Idempotency-Key** — thao tác duyệt/gửi gửi kèm `RowVersion` trong body và `Idempotency-Key` trong header. Conflict → HTTP 409. | Chống race condition khi nhiều người cùng duyệt; chống gửi trùng do retry. | Có thể duyệt trùng, mất dữ liệu, trạng thái không nhất quán. |
| A8 | **Mỗi hồ sơ chỉ có một workflow instance đang chạy** — khi hồ sơ bị trả lại và gửi lại, instance cũ được đóng và tạo instance mới (vòng xử lý mới). | Tránh nhiều token song song không kiểm soát trên cùng hồ sơ. | Logic phức tạp hơn nếu cho phép nhiều instance. |
| A9 | **Multi-tenant theo ABP** — mỗi tenant có dữ liệu tách biệt qua `TenantId`; Host admin quản lý tenant. | ABP Module Zero hỗ trợ sẵn; không cần tự xây. | Nếu bỏ multi-tenant sẽ cần sửa nhiều core ABP. |
| A10 | **Người dùng có thể thuộc nhiều OrganizationUnit và nhiều Role** — quan hệ N-N đã có sẵn trong ABP (AbpUserOrganizationUnits, AbpUserRoles). | Yêu cầu đề bài; ABP hỗ trợ native. | Nếu chỉ 1 OU/1 Role sẽ cần thiết kế lại cấu trúc DataScope. |
| A11 | **Quy trình mẫu chỉ trong seed data** — không hard-code trong code C#/TypeScript. | Đề bài yêu cầu admin tự cấu hình, không sửa code. | Hard-code → không linh hoạt, vi phạm yêu cầu bài. |
| A12 | **SignalR dùng cho thông báo real-time** — khi hồ sơ chuyển bước, người được giao việc nhận thông báo tức thì qua `/signalr`. | Trải nghiệm người dùng tốt hơn so với polling. | Nếu tắt → người dùng phải F5 để thấy việc mới. |
| A13 | **Chỉ hỗ trợ 2 ngôn ngữ: Tiếng Việt (vi) và Tiếng Anh (en)** — localization XML được seed vào DB. | Phù hợp đối tượng sử dụng; đơn giản hóa. | Thêm ngôn ngữ khác cần tạo file XML + seed thêm. |
| A14 | **Không tự tạo migration** — developer tự chạy `dotnet ef migrations add` sau khi agent sửa entity/configuration. | Tránh migration sai gây mất dữ liệu hoặc conflict schema. | Agent không được phép tạo file trong `Migrations/`. |
| A15 | **Sort whitelist** — List API chỉ cho phép sort theo cột được định nghĩa trong whitelist code, không sort theo tên cột tùy ý từ client. | Chống SQL injection qua tên cột; bảo mật. | Nếu cho sort tùy ý → SQL injection hoặc lỗi runtime. |
