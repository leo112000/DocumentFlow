Trước khi bắt đầu, hãy đọc kỹ `AGENTS.md` và `docs/conventions.md`.

Yêu cầu: Ghi nhật ký sử dụng AI vào `docs/ai-usage.md` cho sự việc: `$ARGUMENTS`

Các bước thực hiện:
1. Nếu `docs/ai-usage.md` chưa tồn tại, tạo mới với tiêu đề `# Nhật ký sử dụng AI — DocumentFlow` (tham khảo thêm `docs/AI_USAGE_AND_ASSUMPTIONS.md` nếu có).
2. Thêm một mục mới theo đúng cấu trúc:
   - **Ngày giờ**: Thời điểm hiện tại
   - **Việc giao cho AI**: Mô tả ngắn gọn đầu việc
   - **Prompt tóm tắt**: Ý chính prompt đã dùng
   - **Kết quả**: Đạt được gì, file nào thay đổi
   - **Lỗi AI gây ra** *(nếu có)*: Mô tả lỗi cụ thể
   - **Cách phát hiện**: Phát hiện qua build, test, review hay chạy thực tế
   - **Cách sửa**: Đã khắc phục như thế nào
   - **Bài học / Đề xuất quy tắc mới**: Có cần bổ sung quy tắc gì vào `AGENTS.md` không
3. Kiểm tra lại tính nhất quán (nếu có thay đổi code liên quan thì chạy `dotnet build` + `dotnet test` trước khi báo xong).
