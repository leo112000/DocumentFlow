import { expect, request as pwRequest, test } from '@playwright/test';
import { createAuthedApi } from './helpers/api';
import { loginAsAdmin } from './helpers/auth';

test.describe('Password Management', () => {
  test('Admin reset user password', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_resetpw_${suffix}`;
    const newPassword = `NewPass@${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'Reset',
        surname: 'Target',
        emailAddress: `${userName}@example.com`,
        isActive: true,
        roleNames: [],
        password: '123qwe',
      },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/users');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(userName);
    await searchInput.press('Enter');

    const row = page.locator('tr', { hasText: userName });
    await expect(row).toBeVisible();

    // Click Reset Password button (second icon button in Actions column)
    await row.locator('td').last().locator('button').nth(1).click();

    const modal = page.getByRole('dialog', { name: new RegExp(userName, 'i') });
    await expect(modal).toBeVisible();
    await modal.locator('#adminPassword').fill('123qwe');
    await modal.locator('#newPassword').fill(newPassword);
    await modal.locator('#confirmNewPassword').fill(newPassword);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();

    await expect(modal).toBeHidden();

    // Verify the user can authenticate with the new password
    const checkCtx = await pwRequest.newContext({
      baseURL: 'https://localhost:44311',
      ignoreHTTPSErrors: true,
    });
    const loginRes = await checkCtx.post('/api/TokenAuth/Authenticate', {
      data: { userNameOrEmailAddress: userName, password: newPassword, rememberClient: false },
    });
    expect(loginRes.status()).toBe(200);
    await checkCtx.dispose();
  });

  test('User change own password from header menu', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_chpw_${suffix}`;
    const newPassword = `MyPass@${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'Change',
        surname: 'Self',
        emailAddress: `${userName}@example.com`,
        isActive: true,
        roleNames: ['ADMIN'],
        password: '123qwe',
      },
    });
    await api.dispose();

    // Login as the temporary user
    await page.goto('/user/login');
    await page.locator('#username').fill(userName);
    await page.locator('#password').fill('123qwe');
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

    // Open user profile dropdown in header and click Change/Update Password
    await page.locator('header .ant-dropdown-trigger').last().click();
    await page.locator('.ant-dropdown-menu-item', { hasText: /change password|update password|cập nhật mật khẩu/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.locator('#currentPassword').fill('123qwe');
    await modal.locator('#newPassword').fill(newPassword);
    await modal.locator('#confirmNewPassword').fill(newPassword);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();

    await expect(modal).toBeHidden();

    // Verify authentication with the new password
    const checkCtx = await pwRequest.newContext({
      baseURL: 'https://localhost:44311',
      ignoreHTTPSErrors: true,
    });
    const loginRes = await checkCtx.post('/api/TokenAuth/Authenticate', {
      data: { userNameOrEmailAddress: userName, password: newPassword, rememberClient: false },
    });
    expect(loginRes.status()).toBe(200);
    await checkCtx.dispose();
  });
});
