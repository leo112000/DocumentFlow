# Frontend Web (React SPA)

Dự án giao diện người dùng Single Page Application của DocumentFlow xây dựng trên React 18, Vite và Ant Design v5.

- **Chứa:** Giao diện SPA, quản lý xác thực client, bảng điều khiển, cấu hình cây tổ chức, phân quyền, người dùng, và bộ test E2E Playwright.
- **Quy tắc Kiến trúc & State:**
  - **Phân quyền:** FE chỉ ẩn/hiện thành phần UI dựa theo quyền; Backend luôn kiểm tra bảo mật độc lập.
  - **Zustand:** Chỉ giữ state phía client (`auth`, `UI`, `notifications`). Tuyệt đối không lưu dữ liệu API vào store Zustand.
  - **Tailwind CSS:** Chỉ dùng cho layout/spacing nhanh; không ghi đè style gốc của Ant Design component.
- **Thư mục con:**
  - `src/components/`: Các UI component tái sử dụng (Layout, Modals, Tabs, Panels) đã chuẩn hóa tách nhỏ.
  - `src/pages/`: Các trang nghiệp vụ (Users, Roles, OrganizationUnits, Tenants, Dashboard).
  - `src/services/`: Client API giao tiếp với backend ABP qua axios/http client.
  - `src/stores/`: Zustand store quản lý Auth, Notifications.
  - `src/lib/`: Định nghĩa hằng số `appconst.ts`, enum `enum.ts`, SignalR service `signalrService.ts`.
  - `e2e/`: Kịch bản kiểm thử End-to-End toàn diện bằng Playwright.
- **Lệnh thực thi:**
  - Chạy dev: `npm run dev`
  - Build: `npm run build`
  - Chạy E2E: `npm run test:e2e` (hoặc `npm run test:e2e:ui`)
- **Quy ước:** Xem thêm tại [docs/conventions.md](../docs/conventions.md) và [AGENTS.md](../AGENTS.md).
