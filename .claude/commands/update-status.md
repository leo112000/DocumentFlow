Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Cập nhật tiến độ tính năng vào `docs/features.md` (phạm vi bổ sung nếu có: `$ARGUMENTS`).

Nguyên tắc bắt buộc: **CHỈ GHI NHỮNG GÌ ĐÃ KIỂM TRA THỰC TẾ TRONG CODE VÀ KẾT QUẢ TEST — TUYỆT ĐỐI KHÔNG ĐOÁN.**

Các bước thực hiện:
1. Khảo sát code thực tế ở `aspnet-core/src/` (Entity, AppService, Permission), `aspnet-core/test/`, và `frontend/src/` + `frontend/e2e/`.
2. Chạy `dotnet build`, `dotnet test aspnet-core\test\DocumentFlow.Tests\DocumentFlow.Tests.csproj` (và `npm run build` ở `frontend/` nếu kiểm tra FE) để lấy số liệu pass/fail thực tế.
3. Tạo hoặc cập nhật `docs/features.md` với:
   - Bảng tính năng **Đã hoàn thành** (kèm đường dẫn file thật & trạng thái test).
   - Bảng tính năng **Đang làm / Chưa hoàn thành**.
   - Kết quả chạy build & test mới nhất vừa thực hiện.
