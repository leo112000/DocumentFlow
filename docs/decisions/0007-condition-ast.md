# ADR-0007: Điều kiện rẽ nhánh lưu dạng JSON AST

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Quy trình phê duyệt cần rẽ nhánh theo điều kiện từ dữ liệu hồ sơ (ví dụ: "Nếu Số tiền > 10,000,000 thì route sang Giám đốc"). Admin tự cấu hình điều kiện qua UI mà không cần viết code.

Cần quyết định **format lưu trữ** và **cách evaluate** điều kiện.

## Quyết định

Lưu điều kiện dạng **JSON AST (Abstract Syntax Tree)**:

```json
{
  "op": "and",
  "children": [
    { "op": ">", "left": { "field": "amount" }, "right": { "const": 10000000 } },
    { "op": "==", "left": { "field": "type" }, "right": { "const": "purchase" } }
  ]
}
```

`ConditionEvaluator` trong `DocumentFlow.Core/Workflows/Engine/` parse và evaluate AST này với `FormData` của hồ sơ.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| JSON AST | Structured; type-safe parse; dễ build UI builder | Phải viết evaluator; không thể dùng ngay |
| Plain expression string (ví dụ: `amount > 10000000`) | Dễ nhập tay | Cần lexer/parser riêng hoặc dùng Eval library nguy hiểm |
| Thư viện rule engine (NRules, RulesEngine) | Có sẵn | Overhead; phụ thuộc ngoài; khó serialize đơn giản |
| Stored Procedure / SQL | Chạy nhanh | Không thể test đơn vị; không portable; SQL injection risk |

## Hệ quả

- `ConditionEvaluator` phải test kỹ: happy path, field không tồn tại, kiểu dữ liệu sai, null handling.
- UI builder phải tạo đúng JSON AST — FE serialize, BE deserialize và validate trước khi lưu.
- Hỗ trợ các operator tối thiểu: `==`, `!=`, `>`, `>=`, `<`, `<=`, `and`, `or`, `not`, `in`.
- Không dùng `eval()` hay `Expression.Compile()` với input từ user — parse AST thủ công.
- `WorkflowDefinitionValidator` kiểm tra AST hợp lệ khi admin publish TemplateVersion.
