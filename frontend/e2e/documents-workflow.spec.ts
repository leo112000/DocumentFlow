import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

test.describe('Document Lifecycle & Approval Workflow', () => {
  test('Create draft document, view detail, and submit for approval', async ({ page }) => {
    const suffix = Date.now();
    const title = `Hồ sơ E2E Draft ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/documents');

    // 1. Mở modal Tạo hồ sơ
    await page.getByRole('button', { name: /Tạo mới|Tạo hồ sơ|Tạo/i }).click();
    const modal = page.getByRole('dialog', { name: /Tạo mới hồ sơ|Tạo hồ sơ/i });
    await expect(modal).toBeVisible();

    // 2. Chọn loại hồ sơ
    await modal.locator('#templateId').click();
    const templateOption = page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first();
    await expect(templateOption).toBeVisible();
    await templateOption.click();

    // 3. Nhập tiêu đề
    await modal.locator('#title').fill(title);

    // 4. Chọn phòng ban người tạo
    await modal.locator('#creatorOuId').click();
    const ouOption = page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first();
    await expect(ouOption).toBeVisible();
    await ouOption.click();

    // 5. Điền các trường biểu mẫu động nếu có
    const textInputs = modal.locator('form:nth-child(2) input[type="text"]');
    const inputCount = await textInputs.count();
    for (let i = 0; i < inputCount; i++) {
      const inp = textInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill(`Dữ liệu mẫu E2E ${i + 1}`);
      }
    }

    const numberInputs = modal.locator('form:nth-child(2) .ant-input-number-input');
    const numCount = await numberInputs.count();
    for (let i = 0; i < numCount; i++) {
      const inp = numberInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill('5000000');
      }
    }

    // 6. Bấm "Lưu nháp"
    await modal.getByRole('button', { name: /Lưu nháp/i }).click();
    await expect(modal).toBeHidden();

    // 7. Tìm hồ sơ vừa tạo trong danh sách
    const searchInput = page.getByPlaceholder(/Tìm kiếm/i);
    await searchInput.fill(title);

    const docRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(docRow).toBeVisible();
    await expect(docRow).toContainText('Nháp');

    // 8. Xem chi tiết hồ sơ
    await docRow.locator('button').first().click();
    const detailDrawer = page.locator('.ant-drawer-content, .ant-modal-content');
    await expect(detailDrawer).toBeVisible();
    await expect(detailDrawer.getByText(title)).toBeVisible();
    await expect(detailDrawer.getByText('Nháp')).toBeVisible();

    // Đóng chi tiết
    const closeBtn = detailDrawer.locator('.ant-drawer-close, .ant-modal-close');
    await closeBtn.click();
    await expect(detailDrawer).toBeHidden();

    // 9. Nộp hồ sơ (Submit)
    const submitBtn = docRow.locator('button.ant-btn-primary');
    await submitBtn.click();

    const confirmPopconfirm = page.locator('.ant-popover-inner button.ant-btn-primary, .ant-popconfirm button.ant-btn-primary');
    await confirmPopconfirm.click();

    // Kiểm tra trạng thái chuyển sang Đang xử lý
    await expect(docRow).toContainText('Đang xử lý');
  });

  test('Approve document workflow in Pending Tasks', async ({ page }) => {
    const suffix = Date.now();
    const title = `Hồ sơ E2E Phê duyệt ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/documents');

    // 1. Tạo và Gửi ngay (SaveAndSubmit)
    await page.getByRole('button', { name: /Tạo mới|Tạo hồ sơ|Tạo/i }).click();
    const modal = page.getByRole('dialog', { name: /Tạo mới hồ sơ|Tạo hồ sơ/i });
    await expect(modal).toBeVisible();

    await modal.locator('#templateId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();

    await modal.locator('#title').fill(title);

    await modal.locator('#creatorOuId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();

    // Điền form động nếu có
    const textInputs = modal.locator('form:nth-child(2) input[type="text"]');
    const inputCount = await textInputs.count();
    for (let i = 0; i < inputCount; i++) {
      const inp = textInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill(`Dữ liệu phê duyệt ${i + 1}`);
      }
    }

    const numberInputs = modal.locator('form:nth-child(2) .ant-input-number-input');
    const numCount = await numberInputs.count();
    for (let i = 0; i < numCount; i++) {
      const inp = numberInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill('2000000');
      }
    }

    // Bấm Gửi phê duyệt
    await modal.getByRole('button', { name: /Gửi phê duyệt/i }).click();
    await expect(modal).toBeHidden();

    // 2. Chuyển sang trang Việc cần xử lý
    await page.goto('/pending-tasks');

    // Tìm dòng task vừa tạo
    const taskRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(taskRow).toBeVisible();

    // 3. Bấm Phê duyệt (nút thứ 2 trong nhóm actions)
    const approveBtn = taskRow.locator('button.ant-btn-primary');
    await approveBtn.click();

    const actionModal = page.getByRole('dialog', { name: /Phê duyệt/i });
    await expect(actionModal).toBeVisible();
    await actionModal.locator('textarea').fill('Đồng ý phê duyệt hồ sơ E2E tự động');
    await actionModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(actionModal).toBeHidden();

    // Task biến mất khỏi danh sách chờ duyệt
    await expect(taskRow).toBeHidden();

    // 4. Kiểm tra lịch sử hồ sơ
    await page.goto('/documents');
    await page.getByPlaceholder(/Tìm kiếm/i).fill(title);
    const docRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(docRow).toBeVisible();

    // Mở xem chi tiết
    await docRow.locator('button').first().click();
    const detailDrawer = page.locator('.ant-drawer-content, .ant-modal-content');
    await expect(detailDrawer).toBeVisible();
    await expect(detailDrawer.getByText(/Đồng ý phê duyệt hồ sơ E2E tự động/)).toBeVisible();
  });

  test('Return document workflow with comment', async ({ page }) => {
    const suffix = Date.now();
    const title = `Hồ sơ E2E Trả lại ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/documents');

    // 1. Tạo và Gửi ngay
    await page.getByRole('button', { name: /Tạo mới|Tạo hồ sơ|Tạo/i }).click();
    const modal = page.getByRole('dialog', { name: /Tạo mới hồ sơ|Tạo hồ sơ/i });
    await expect(modal).toBeVisible();

    await modal.locator('#templateId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();
    await modal.locator('#title').fill(title);

    await modal.locator('#creatorOuId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();

    const numberInputs = modal.locator('form:nth-child(2) .ant-input-number-input');
    const numCount = await numberInputs.count();
    for (let i = 0; i < numCount; i++) {
      const inp = numberInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill('1500000');
      }
    }

    await modal.getByRole('button', { name: /Gửi phê duyệt/i }).click();
    await expect(modal).toBeHidden();

    // 2. Sang Việc cần xử lý và Trả lại
    await page.goto('/pending-tasks');
    const taskRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(taskRow).toBeVisible();

    // Nút thứ 3 là Trả lại (Rollback)
    const returnBtn = taskRow.locator('button').nth(2);
    await returnBtn.click();

    const actionModal = page.getByRole('dialog', { name: /Trả lại/i });
    await expect(actionModal).toBeVisible();
    await actionModal.locator('textarea').fill('Thiếu chứng từ chứng minh chi phí');
    await actionModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(actionModal).toBeHidden();

    // 3. Kiểm tra trạng thái Bị trả lại
    await page.goto('/documents');
    await page.getByPlaceholder(/Tìm kiếm/i).fill(title);
    const docRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(docRow).toBeVisible();
    await expect(docRow).toContainText('Bị trả lại');
  });

  test('Reject document workflow with comment', async ({ page }) => {
    const suffix = Date.now();
    const title = `Hồ sơ E2E Từ chối ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/documents');

    // 1. Tạo và Gửi ngay
    await page.getByRole('button', { name: /Tạo mới|Tạo hồ sơ|Tạo/i }).click();
    const modal = page.getByRole('dialog', { name: /Tạo mới hồ sơ|Tạo hồ sơ/i });
    await expect(modal).toBeVisible();

    await modal.locator('#templateId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();
    await modal.locator('#title').fill(title);

    await modal.locator('#creatorOuId').click();
    await page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').first().click();

    const numberInputs = modal.locator('form:nth-child(2) .ant-input-number-input');
    const numCount = await numberInputs.count();
    for (let i = 0; i < numCount; i++) {
      const inp = numberInputs.nth(i);
      const val = await inp.inputValue();
      if (!val) {
        await inp.fill('50000000');
      }
    }

    await modal.getByRole('button', { name: /Gửi phê duyệt/i }).click();
    await expect(modal).toBeHidden();

    // 2. Sang Việc cần xử lý và Từ chối
    await page.goto('/pending-tasks');
    const taskRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(taskRow).toBeVisible();

    // Nút thứ 4 là Từ chối (Close/Danger)
    const rejectBtn = taskRow.locator('button.ant-btn-dangerous');
    await rejectBtn.click();

    const actionModal = page.getByRole('dialog', { name: /Từ chối/i });
    await expect(actionModal).toBeVisible();
    await actionModal.locator('textarea').fill('Chi phí quá lớn không được phê duyệt');
    await actionModal.getByRole('button', { name: /Xác nhận/i }).click();
    await expect(actionModal).toBeHidden();

    // 3. Kiểm tra trạng thái Bị từ chối
    await page.goto('/documents');
    await page.getByPlaceholder(/Tìm kiếm/i).fill(title);
    const docRow = page.locator('tr.ant-table-row', { hasText: title });
    await expect(docRow).toBeVisible();
    await expect(docRow).toContainText('Bị từ chối');
  });

  test('Export documents to Excel spreadsheet', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/documents');

    // Chờ bảng hiển thị
    await expect(page.locator('.ant-table')).toBeVisible();

    // Lắng nghe sự kiện download
    const downloadPromise = page.waitForEvent('download', { timeout: 15_000 });
    await page.getByRole('button', { name: /Xuất Excel/i }).click();

    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.xlsx$/i);
  });
});
