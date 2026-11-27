# ADR-0005: Optimistic Concurrency với RowVersion + Idempotency-Key

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Hành động duyệt/gửi hồ sơ là thao tác quan trọng, có thể xảy ra:
- **Race condition**: hai người cùng duyệt một bước (nhiều tab, nhiều thiết bị).
- **Duplicate request**: client retry do timeout gửi trùng request.

## Quyết định

Áp dụng **hai lớp bảo vệ**:

1. **Optimistic Concurrency (RowVersion)**  
   - `Document` có cột `RowVersion` kiểu `timestamp` (SQL Server tự tăng mỗi khi row thay đổi).
   - Client gửi `RowVersion` hiện tại trong request body.
   - EF Core tự so sánh khi `SaveChanges()`; nếu khác → ném `DbUpdateConcurrencyException` → API trả HTTP **409 Conflict**.

2. **Idempotency-Key (HTTP Header)**  
   - Client sinh UUID duy nhất và gửi trong header `Idempotency-Key` cho mỗi hành động duyệt/gửi.
   - Server lưu key vào bảng `IdempotencyKeys` (TTL 24h).
   - Nếu key đã xử lý → trả response đã lưu cache, không xử lý lại.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| RowVersion + Idempotency-Key | Bảo vệ toàn diện cả race và duplicate | Phức tạp hơn một chút ở client |
| Pessimistic locking | Chắc chắn | Giữ lock → deadlock; không scale |
| Chỉ RowVersion | Chống race | Vẫn bị duplicate nếu client retry sau khi server đã xử lý |
| Chỉ Idempotency-Key | Chống duplicate | Vẫn bị race nếu hai request khác key đến cùng lúc |

## Hệ quả

- Mọi API endpoint duyệt/gửi (`/approve`, `/submit`, `/return`, `/reject`) phải kiểm tra cả hai.
- Test concurrency cần SQL Server thật (`DocumentFlow.IntegrationTests`) — EF Core InMemory không hỗ trợ `rowversion`.
- Client FE phải lưu `rowVersion` từ response và gửi lại trong request tiếp theo.
- Lỗi 409 → FE hiển thị "Hồ sơ đã được xử lý bởi người khác, vui lòng tải lại trang."
