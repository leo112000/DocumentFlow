Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Viết kiểm thử cho đối tượng: `$ARGUMENTS`

Quy trình bắt buộc (2 giai đoạn):
1. Đọc mã nguồn của class/method được chỉ định trong `$ARGUMENTS` và các file liên quan.
2. **DỪNG LẠI và liệt kê danh sách test case dự kiến** theo 5 nhóm:
   - Happy path
   - Trường hợp biên (boundary / empty / max length / paging limit)
   - Lỗi nghiệp vụ & dữ liệu không hợp lệ
   - Phân quyền & DataScope
   - Xử lý đồng thời / Idempotency (nếu là thao tác duyệt/chuyển trạng thái)
3. **Chờ tôi xác nhận** danh sách test case trước khi tạo hoặc sửa bất kỳ file test nào.
4. Sau khi được xác nhận, viết test trong `DocumentFlow.Tests` (hoặc `frontend/e2e/` nếu là Playwright), chạy `dotnet build` và `dotnet test` (hoặc `npm run test:e2e`) pass 100% trước khi báo xong.
