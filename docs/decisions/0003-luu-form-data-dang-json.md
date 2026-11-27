# ADR-0003: Lưu dữ liệu biểu mẫu dạng JSON

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Mỗi loại hồ sơ có biểu mẫu khác nhau (số lượng trường, kiểu dữ liệu tùy ý do admin cấu hình). Cần lưu giá trị các trường khi người dùng điền hồ sơ.

Hai cách lưu trữ phổ biến:
1. **EAV (Entity-Attribute-Value)** — mỗi giá trị một row trong bảng riêng.
2. **JSON column** — toàn bộ dữ liệu form lưu trong một cột JSON.

## Quyết định

Lưu dữ liệu biểu mẫu dạng **JSON** trong cột `FormData` (nvarchar(max) / jsonb) của bảng `Documents`.

Schema của JSON do `FormSchema` (cột `FieldsJson` trong `TemplateVersions`) định nghĩa.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| JSON column | Đơn giản; schema linh hoạt; ít bảng; dễ serialize | Khó query theo field cụ thể; không có FK constraint trên field |
| EAV | Query theo field dễ; có thể index | Cực kỳ phức tạp; join nhiều; chậm; schema cứng nhắc hơn tưởng |
| Bảng riêng mỗi DocumentType | Type-safe; query dễ | Phải tạo migration mỗi khi admin thêm loại hồ sơ; không khả thi |

## Hệ quả

- `Document.FormData` lưu `Dictionary<string, object>` serialize thành JSON.
- Validation dữ liệu form thực hiện ở AppService bằng cách đọc `FormSchema`.
- Tìm kiếm/filter theo field cụ thể cần `JSON_VALUE()` hoặc full-text search — không dùng EF LINQ thông thường.
- Điều kiện rẽ nhánh trong WorkflowEngine đọc `FormData` để evaluate — cần đảm bảo key khớp với `fieldKey` trong schema.
