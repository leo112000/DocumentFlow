# ADR-0002: Tự viết WorkflowEngine thay vì dùng thư viện có sẵn

**Trạng thái:** Accepted  
**Ngày:** 2024

---

## Bối cảnh

Dự án cần engine xử lý quy trình phê duyệt động: có bước tuần tự, nhánh song song (parallel gateway), rẽ nhánh điều kiện (exclusive gateway), và khả năng trả lại (sendback).

Các thư viện workflow phổ biến cho .NET: Elsa Workflows, Workflow Core, NWorkflow, Windows Workflow Foundation.

## Quyết định

Tự viết **WorkflowEngine** dạng pure domain service trong `DocumentFlow.Core/Workflows/Engine/`.

- Không tham chiếu EF Core, `DbContext`, hay `IRepository`.
- Nhận `WorkflowDefinition` + `WorkflowContext` qua tham số.
- Trả danh sách `WorkflowEvent` (kết quả, bước tiếp, assignees) không có side-effect.
- Điều kiện đánh giá qua `ConditionEvaluator` (parse JSON AST).
- Validation định nghĩa qua `WorkflowDefinitionValidator`.

## Phương án đã cân nhắc

| Phương án | Ưu | Nhược |
|---|---|---|
| Tự viết | Fit 100% nghiệp vụ; pure domain; dễ test; không phụ thuộc | Tốn công xây ban đầu |
| Elsa Workflows | Mature, nhiều tính năng | Phức tạp, khó tích hợp với ABP, overhead lớn |
| Workflow Core | Nhẹ hơn Elsa | Vẫn có abstraction layer không cần thiết; khó customize |
| Windows Workflow Foundation | Có sẵn trong .NET | Deprecated; nặng; không phù hợp web API |

## Hệ quả

- WorkflowEngine **không được inject** `IRepository` hay `DbContext` — nếu cần dữ liệu phải truyền qua tham số.
- AppService có trách nhiệm load đủ dữ liệu, gọi Engine, persist kết quả.
- Dễ test đơn vị: không cần DB, không cần mock repository.
- Mọi thay đổi trạng thái hồ sơ **bắt buộc** đi qua `WorkflowEngine.Process()` — không set `Status` trực tiếp.
