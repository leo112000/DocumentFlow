Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Review thay đổi hiện tại (`git diff`, phạm vi bổ sung nếu có: `$ARGUMENTS`).

Quy tắc: **CHỈ BÁO LỖI VÀ NHẬN XÉT, KHÔNG TỰ Ý SỬA CODE.**

Kiểm tra theo checklist sau:
1. Vi phạm quy tắc bắt buộc trong `AGENTS.md` (setter public trên entity, trả entity trực tiếp ra API, sửa file trong `Migrations/`, hard-code quy trình mẫu, bỏ qua `WorkflowEngine`, sửa `TemplateVersion` đã `Published`).
2. Thiếu unit test / integration test cho logic mới.
3. N+1 query hoặc thiếu `.AsNoTracking()` / projection trên API danh sách.
4. Thiếu `ApplyDataScope()` khi truy vấn `Document`.
5. Thiếu `[AbpAuthorize(...)]` hoặc kiểm tra quyền sở hữu / `ManageAll`.
6. Lỗi concurrency / thiếu `RowVersion` + `Idempotency-Key` ở thao tác duyệt.
7. Lỗ hổng bảo mật (sort injection, lộ secret, thiếu validation đầu vào).

Chạy `dotnet build` và `dotnet test` (không sửa code) để đối chiếu kết quả thực tế trước khi xuất báo cáo review theo mức độ nghiêm trọng (Critical / High / Medium / Low) kèm file và số dòng cụ thể.
