# ADR-0006: Offset Paging cho List API

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

List API cần trả về danh sách hồ sơ, người dùng, vai trò... với phân trang. Có hai phương pháp phổ biến:
- **Offset paging**: `SKIP n TAKE m` — dựa trên số trang và kích thước trang.
- **Cursor/Keyset paging**: dùng giá trị cột cuối trang trước làm điểm bắt đầu trang tiếp.

## Quyết định

Dùng **offset paging** với `SkipCount` và `MaxResultCount` (tối đa 100).

Kế thừa `PagedAndSortedResultRequestDto` của ABP — đã có validation `MaxResultCount` sẵn.

Sort theo **whitelist cột** được định nghĩa trong code — không nhận tên cột tùy ý từ client.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| Offset paging | Đơn giản; hỗ trợ nhảy trang bất kỳ; ABP có sẵn | Chậm với bảng lớn (>100k row) vì phải scan |
| Cursor paging | Hiệu năng tốt với bảng lớn; ổn định khi insert giữa chừng | Không nhảy trang; phức tạp hơn; ABP không hỗ trợ native |

## Hệ quả

- `MaxResultCount <= 100` — validation ở DTO, trả 400 nếu vượt quá.
- Sort whitelist ví dụ: `["CreationTime", "LastModificationTime", "Title", "Status"]` — API trả 400 nếu sort theo cột không có trong list.
- `AsNoTracking()` bắt buộc cho mọi list query — không cần track thay đổi khi chỉ đọc.
- Projection sang DTO (`Select(d => new DocumentDto {...})`) — không load toàn bộ entity.
- Nếu hệ thống có >100k hồ sơ trong tương lai → xem xét chuyển sang cursor paging cho bảng `Documents`.
