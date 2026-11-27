# ADR-0004: Biểu mẫu và Quy trình dùng chung phiên bản (TemplateVersion)

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Mỗi loại hồ sơ (`DocumentType`) cần có biểu mẫu (form fields) và quy trình phê duyệt (workflow steps). Khi admin sửa biểu mẫu hoặc quy trình, hồ sơ đang chạy giữa chừng không được bị ảnh hưởng.

Hai phương án thiết kế:
1. **Version riêng biệt** — `FormVersion` và `WorkflowVersion` tách nhau, một hồ sơ tham chiếu hai version.
2. **Version chung** — `TemplateVersion` chứa cả form schema và workflow definition; một hồ sơ chỉ tham chiếu một version.

## Quyết định

Dùng **TemplateVersion chung**: một bản ghi `TemplateVersion` chứa cả `FieldsJson` (form schema) và `WorkflowJson` (workflow definition).

Khi admin muốn sửa (form hoặc quy trình), tạo `TemplateVersion` mới ở trạng thái `Draft`, chỉnh sửa, rồi Publish.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| Version chung | Đơn giản; hồ sơ chỉ cần 1 FK; dễ clone; atomic publish | Form và workflow luôn bị version cùng nhau dù chỉ sửa 1 bên |
| Version riêng | Linh hoạt sửa độc lập | 2 FK phức tạp hơn; phải đảm bảo tương thích giữa 2 version khi evaluate |

## Hệ quả

- `TemplateVersion.Status`: `Draft` → `Published` → (`Deprecated`).
- **TemplateVersion đã Published là bất biến** — mọi chỉnh sửa phải clone thành Draft mới.
- `Document.TemplateVersionId` trỏ đến version tại thời điểm tạo hồ sơ — hồ sơ cũ không bị ảnh hưởng khi publish version mới.
- Clone operation: copy `FieldsJson` + `WorkflowJson` sang Draft mới, tăng `VersionNumber`.
