# AI Usage, Assumptions & Problem-Solving Log

> Tài liệu ghi nhận các giả định nghiệp vụ, quá trình sử dụng AI, các vấn đề gặp phải và cách xử lý để phục vụ bàn giao.

## 1. Các giả định nghiệp vụ (Business Assumptions)

| STT | Hạng mục | Giả định áp dụng | Lý do |
| --- | --- | --- | --- |
| 1 | Tổ chức & Phòng ban | Một người dùng có thể thuộc nhiều phòng ban; mỗi liên kết User–Department có thể gắn cờ `IsPrimary` hoặc chức danh/vai trò tại phòng ban đó. | Hỗ trợ phân công người duyệt theo phòng ban của người tạo hoặc phòng ban chỉ định. |
| 2 | Biểu mẫu động | Cấu hình trường, điều kiện hiển thị và validation được lưu dạng JSON schema gắn với `FormVersion`. Tệp đính kèm lưu metadata trong DB và file trên local storage (`App_Data/Uploads`). | Linh hoạt mở rộng loại trường mà không phải thay đổi schema DB liên tục. |
| 3 | Quy trình phê duyệt động | Mô hình hóa dưới dạng đồ thị có hướng không chu trình (DAG: `Start`, `Approval`, `Condition`, `ParallelSplit`, `ParallelJoin`, `End`). | Đảm bảo hỗ trợ cả tuần tự, song song và rẽ nhánh dữ liệu, đồng thời kiểm tra được vòng lặp/nút cô lập trước khi publish. |
| 4 | Phê duyệt song song | Mặc định nhánh song song yêu cầu tất cả nhánh hoàn thành (`ALL` / `AND` join) trước khi đi tiếp; nếu một nhánh `Reject` thì dừng quy trình (hoặc cấu hình theo rule). | Đảm bảo an toàn nghiệp vụ, không bỏ qua bước phê duyệt. |
| 5 | Trả lại hồ sơ (Return) | Cho phép trả lại cho người tạo (để sửa và gửi lại) hoặc trả lại bước trước đó; toàn bộ lịch sử trước đó được giữ nguyên. | Đáp ứng nhu cầu thực tế mà không làm mất audit trail. |
| 6 | Phiên bản (Versioning) | Khi `Form` hoặc `Workflow` đã `Published` có thay đổi, hệ thống tạo `Version` mới (`Draft` -> `Published`). Hồ sơ đã gửi giữ nguyên `FormVersionId` và `WorkflowVersionId` tại thời điểm gửi. | Đảm bảo tính nhất quán cho hồ sơ đang xử lý. |

---

## 2. Nhật ký sử dụng AI & Vấn đề kỹ thuật đã xử lý

### Vấn đề 1: Lỗi `IDX10720` khi đăng nhập JWT trên .NET 9 / ABP 10.2
- **Hiện tượng**: Gọi `POST /api/TokenAuth/Authenticate` trả về HTTP 500 với lỗi `IDX10720: Unable to create KeyedHashAlgorithm for algorithm 'HS256', the key size must be greater than: '256' bits, key has '240' bits`.
- **Nguyên nhân**: `Authentication:JwtBearer:SecurityKey` mặc định từ template chỉ có 30 ký tự (240 bits), trong khi thư viện `Microsoft.IdentityModel.Tokens` mới yêu cầu tối thiểu 256 bits (32 ký tự).
- **Giải pháp**: Cập nhật `SecurityKey` trong `aspnet-core/src/DocumentFlow.Web.Host/appsettings.json` lên >= 32 ký tự.

### Vấn đề 2: Chuyển đổi Frontend sang React + Vite + Ant Design + Tailwind CSS + Zustand
- **Hiện tượng**: Template `reactjs/` đi kèm ABP sử dụng `react-scripts` 3.x (Webpack 4, React 16, MobX), gặp xung đột OpenSSL trên Node.js v22 và rule ESLint cũ.
- **Giải pháp**: Giữ nguyên backend ABP (.NET 9) làm REST API + SignalR host, xây dựng frontend mới bằng React + Vite + Ant Design v5 + Tailwind CSS + Zustand, đồng thời bổ sung Playwright E2E test.

*(Tiếp tục bổ sung các vấn đề & giải pháp mới phát sinh trong quá trình phát triển...)*
