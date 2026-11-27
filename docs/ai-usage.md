# Nhật ký sử dụng AI — DocumentFlow

## 1. Công cụ AI đã dùng

| Công cụ | Phiên bản | Vai trò |
|---|---|---|
| Antigravity (Google DeepMind) | Gemini 2.5 Pro | Agent chính — viết code, tạo tài liệu, chạy lệnh |

---

## 2. Cách tổ chức làm việc với AI

**Hệ thống hướng dẫn:**
- `AGENTS.md` — quy tắc bắt buộc, cấu trúc project, lệnh thực thi. AI đọc trước mỗi task.
- `docs/conventions.md` — mẫu code chuẩn (Delegation là ví dụ xuyên suốt). AI bắt chước theo.
- `docs/assumptions.md` — giả định nghiệp vụ. AI không tự đoán ngoài phạm vi này.

**Lệnh slash (`.claude/commands/`):**
| Lệnh | Mục đích |
|---|---|
| `/new-entity` | Tạo entity + config + DTO + test theo mẫu Delegation |
| `/new-appservice` | Tạo AppService CRUD có permission, paging, DataScope |
| `/write-tests` | Viết test: liệt kê case trước, chờ xác nhận, rồi mới code |
| `/review` | Review `git diff` theo checklist AGENTS.md, chỉ báo lỗi |
| `/log-ai` | Thêm mục vào nhật ký này |
| `/update-status` | Cập nhật `docs/features.md` theo code thực tế |

---

## 3. Nhật ký

### Session 1 — Khởi tạo dự án & khảo sát

**Ngày:** 2026-11-25  
**Việc giao cho AI:** Khảo sát repo template ASP.NET Boilerplate, tạo AGENTS.md, CLAUDE.md, .editorconfig, .claude/settings.json.  
**Prompt tóm tắt:** "Khảo sát cấu trúc solution thực tế. Tạo AGENTS.md tối đa 150 dòng tiếng Việt gồm: stack, cấu trúc thư mục, lệnh, quy tắc. Tạo CLAUDE.md và .github/copilot-instructions.md."  
**Kết quả:** `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.claude/settings.json`, `.claude/settings.local.json`, `.editorconfig` tạo thành công.  
**Lỗi AI gây ra:** Nhầm lẫn ký hiệu ABP.io vs ASP.NET Boilerplate (guide gốc dùng `Domain`, code thực tế dùng `Core`).  
**Cách phát hiện:** Chạy `dotnet build` → xác nhận namespace thực tế.  
**Cách sửa:** AI tự đọc file `.csproj` và điều chỉnh AGENTS.md theo namespace thực.  
**Bài học:** Luôn đọc file thực tế trước khi viết tài liệu — không giả định theo tên quen thuộc.

---

### Session 2 — Tạo docs/conventions.md & cài đặt Delegation feature

**Ngày:** 2026-11-25  
**Việc giao cho AI:** Tạo entity Delegation (kèm config EF, permission, DTO, AppService, unit test) làm mẫu cho `docs/conventions.md`.  
**Prompt tóm tắt:** "Dùng entity Delegation làm ví dụ xuyên suốt. Tạo code thật trong repo. Chạy dotnet build và dotnet test đến khi pass."  
**Kết quả:** 10/10 unit test pass. `docs/conventions.md` hoàn chỉnh với link đến file thật.  
**Lỗi AI gây ra:**  
1. `IMayHaveTenant.TenantId.set` không public → compilation error.  
2. `FullAuditedAggregateRoot<Guid>` constructor không có 1 tham số.  
3. Dùng `GuidGenerator.Create()` không có trong context (cần `SequentialGuidGenerator.Instance.Create()`).  
**Cách phát hiện:** `dotnet build` báo lỗi.  
**Cách sửa:** Thêm explicit interface implementation; thêm `: base(id)`; đổi sang `SequentialGuidGenerator.Instance.Create()`.  
**Bài học:** Thêm vào AGENTS.md: "Dùng `SequentialGuidGenerator.Instance.Create()` trong AppService, không dùng `GuidGenerator`."

---

### Session 3 — Refactor Frontend

**Ngày:** 2026-11-26  
**Việc giao cho AI:** Tách component, tạo `enum.ts`, `appconst.ts`, `PermissionNames` const, SignalR service, Notification store.  
**Prompt tóm tắt:** "File FE không quá dài. Tách ra component chuẩn. Chuyển permission vào appconst. Tách enum ra file riêng."  
**Kết quả:** 17 file TSX tách ra, build pass (0 TS error), `npm run build` OK.  
**Lỗi AI gây ra:**  
1. `FindUsers`/`FindRoles` API trả 405 Method Not Allowed (AI gọi GET thay vì POST).  
2. Playwright test edit user fail — selector `button.first()` match nhầm Switch component.  
3. Playwright: tree không expand → modal member không hiển thị.  
4. Playwright: `ant-modal` strict mode violation (nhiều modal cùng lúc).  
**Cách phát hiện:** Playwright E2E run → 23 test, một số fail.  
**Cách sửa:**  
1. Đổi `http.get` → `http.post` cho FindUsers/FindRoles.  
2. Dùng `row.locator('td').last().locator('button').first()` thay vì `row.locator('button').first()`.  
3. Thêm `expandedKeys` state + `useEffect` auto-expand.  
4. Dùng `page.getByRole('dialog', { name: /.../ })` thay `.ant-modal`.  
**Bài học:** Playwright selector phải scope theo context cụ thể; ABP REST endpoint cho collection operations dùng POST.

---

### Session 4 — Tạo tài liệu hoàn chỉnh

**Ngày:** 2026-11-27  
**Việc giao cho AI:** Tạo 6 file docs: `domain-glossary.md`, `assumptions.md`, 7 ADR, `features.md`, `test-cases.md`, `ai-usage.md`.  
**Prompt tóm tắt:** "Tạo các file docs tiếng Việt. features.md phải phản ánh code thực tế (không đoán). Khảo sát file .cs và .tsx trước."  
**Kết quả:** Tất cả 6 file tạo thành công. features.md dựa trên khảo sát thực tế (Get-ChildItem + dotnet test).  
**Lỗi AI gây ra:** Chưa phát sinh.  
**Bài học:** —

---

## 4. Tổng kết

### AI làm tốt ✅

- Scaffolding code từ mẫu (entity → config → DTO → AppService → test) rất nhanh.
- Viết tài liệu có cấu trúc (ADR, glossary, assumptions) với chất lượng cao.
- Tự debug compilation error qua output `dotnet build`.
- Viết Playwright test selector sau khi biết HTML structure của Ant Design.
- Tái cấu trúc frontend component theo nguyên tắc single responsibility.

### AI làm sai ⚠️

- Nhầm ABP.io vs ASP.NET Boilerplate namespace (sửa được ngay sau khi đọc file thực).
- Gọi sai HTTP method cho một số endpoint ABP (GET thay vì POST).
- Selector Playwright quá chung chung khi có nhiều element cùng loại.
- Dùng API `GuidGenerator` không tồn tại trong context DI.

### Phần tự viết tay ✍️

- Thiết kế nghiệp vụ (requirements, workflow rules) — AI chỉ implement theo spec.
- Quyết định kiến trúc cuối cùng (ADR) — AI đề xuất, người dùng phê duyệt.
- Seed data quy trình mẫu — sẽ tự cấu hình qua UI hoặc seed script tay.
- Cấu hình môi trường production (`appsettings.Production.json`) — không để AI đụng vào.
