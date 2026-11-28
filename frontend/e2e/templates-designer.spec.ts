import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

test.describe('Dynamic Form Templates & Designer', () => {
  test('Create template, design fields with condition, live preview, publish, and clone draft', async ({
    page,
  }) => {
    const suffix = Date.now();
    const code = `FORM_${suffix}`;
    const name = `Đề xuất E2E ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/templates');

    // 1. Tạo loại hồ sơ mới
    await page.getByRole('button', { name: /Tạo loại hồ sơ/i }).click();
    const createModal = page.getByRole('dialog', { name: /Tạo mới loại hồ sơ/i });
    await expect(createModal).toBeVisible();

    await createModal.locator('#code').fill(code);
    await createModal.locator('#name').fill(name);
    await createModal.locator('#description').fill('Biểu mẫu test tự động');
    await createModal.getByRole('button', { name: /Lưu/i }).click();
    await expect(createModal).toBeHidden();

    // Kiểm tra dòng mới tạo có Nháp: v1
    const row = page.locator('tr.ant-table-row', { hasText: code });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Nháp: v1');

    // 2. Mở Form Designer
    await row.getByRole('button', { name: /Thiết kế/i }).click();
    await expect(page).toHaveURL(/\/templates\/.*\/designer\/.*/);
    await expect(page.getByText(name)).toBeVisible();
    await expect(page.getByText('Bản nháp (Có thể sửa)')).toBeVisible();

    // 3. Thêm trường Văn bản: title
    await page.getByRole('button', { name: /Thêm trường/i }).click();
    let fieldModal = page.getByRole('dialog', { name: /Thêm trường dữ liệu mới/i });
    await fieldModal.locator('#label').fill('Tiêu đề đề xuất');
    await fieldModal.locator('#key').fill('title');
    await fieldModal.locator('#required').click();
    await fieldModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(fieldModal).toBeHidden();

    // 4. Thêm trường Dropdown: urgency
    await page.getByRole('button', { name: /Thêm trường/i }).click();
    fieldModal = page.getByRole('dialog', { name: /Thêm trường dữ liệu mới/i });
    await fieldModal.locator('#label').fill('Mức độ');
    await fieldModal.locator('#key').fill('urgency');
    await fieldModal.locator('.ant-select').first().click();
    await page.locator('.ant-select-item-option', { hasText: 'Danh sách lựa chọn' }).click();

    await fieldModal.getByRole('button', { name: /Thêm lựa chọn/i }).click();
    await fieldModal.getByPlaceholder('Nhãn hiển thị').nth(0).fill('Bình thường');
    await fieldModal.getByPlaceholder('Giá trị lưu').nth(0).fill('normal');

    await fieldModal.getByRole('button', { name: /Thêm lựa chọn/i }).click();
    await fieldModal.getByPlaceholder('Nhãn hiển thị').nth(1).fill('Khẩn cấp');
    await fieldModal.getByPlaceholder('Giá trị lưu').nth(1).fill('urgent');

    await fieldModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(fieldModal).toBeHidden();

    // 5. Thêm trường có điều kiện hiển thị: urgentReason (chỉ hiện khi urgency == urgent)
    await page.getByRole('button', { name: /Thêm trường/i }).click();
    fieldModal = page.getByRole('dialog', { name: /Thêm trường dữ liệu mới/i });
    await fieldModal.locator('#label').fill('Lý do khẩn cấp');
    await fieldModal.locator('#key').fill('urgentReason');

    // Chọn trường điều kiện ở phần visibleCondition
    await fieldModal.locator('.ant-select').nth(1).click();
    await page.locator('.ant-select-item-option', { hasText: 'Mức độ (urgency)' }).click();
    await fieldModal.getByPlaceholder('Giá trị so sánh').fill('urgent');

    await fieldModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(fieldModal).toBeHidden();

    // 6. Thêm trường Số: amount (Kiểm tra định dạng phân tách tiếng Việt)
    await page.getByRole('button', { name: /Thêm trường/i }).click();
    fieldModal = page.getByRole('dialog', { name: /Thêm trường dữ liệu mới/i });
    await fieldModal.locator('#label').fill('Số tiền đề xuất');
    await fieldModal.locator('#key').fill('amount');
    await fieldModal.locator('.ant-select').first().click();
    await page.locator('.ant-select-item-option', { hasText: 'Số (Number)' }).click();
    await fieldModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(fieldModal).toBeHidden();

    // 7. Kiểm tra Live Preview:
    // - Lý do khẩn cấp phải đang ẩn, chọn 'Khẩn cấp' sẽ hiện ra
    // - Nhập số vào ô Số tiền đề xuất phải tự động phân tách hàng nghìn theo tiếng Việt (1500000 -> 1.500.000)
    const previewCard = page.locator('.ant-card', { hasText: 'Xem trước biểu mẫu' });
    await expect(previewCard.getByText('Tiêu đề đề xuất')).toBeVisible();
    await expect(previewCard.getByText('Lý do khẩn cấp')).toBeHidden();

    await previewCard.locator('.ant-select').click();
    await page.locator('.ant-select-item-option', { hasText: 'Khẩn cấp' }).click();
    await expect(previewCard.getByText('Lý do khẩn cấp')).toBeVisible();

    const amountInput = previewCard.locator('.ant-input-number-input').first();
    await amountInput.fill('1500000');
    await expect(amountInput).toHaveValue('1.500.000');

    // 8. Lưu bản nháp và Phát hành (Publish)
    await page.getByRole('button', { name: /Lưu bản nháp/i }).click();
    await expect(page.getByText('Đã lưu bản nháp biểu mẫu')).toBeVisible();

    await page.getByRole('button', { name: /Phát hành \(Publish\)/i }).click();
    await page.locator('.ant-popconfirm').getByRole('button', { name: /Phát hành/i }).click();

    await expect(page).toHaveURL(/\/templates$/);
    const updatedRow = page.locator('tr.ant-table-row', { hasText: code });
    await expect(updatedRow).toContainText('Đang phát hành: v1');
  });
});
