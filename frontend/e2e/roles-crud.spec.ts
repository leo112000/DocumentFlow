import { expect, test } from '@playwright/test';
import { createAuthedApi } from './helpers/api';
import { loginAsAdmin } from './helpers/auth';

test.describe('Roles CRUD', () => {
  test('Create role', async ({ page }) => {
    const suffix = Date.now();
    const roleName = `E2E_Create_${suffix}`;
    const displayName = `E2E Create Role ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/roles');

    await page.getByRole('button', { name: /create new role|new role/i }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    await modal.locator('#name').fill(roleName);
    await modal.locator('#displayName').fill(displayName);
    await modal.locator('#description').fill('Created by Playwright');

    await modal.getByRole('tab', { name: /permissions/i }).click();
    await modal.locator('.ant-checkbox-wrapper').first().click();

    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(roleName);
    await searchInput.press('Enter');
    await expect(page.locator('tr', { hasText: roleName })).toBeVisible();
  });

  test('Search role', async ({ page }) => {
    const suffix = Date.now();
    const roleName = `E2E_Search_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Role/Create', {
      data: { name: roleName, displayName: `Search Role ${suffix}`, description: '', grantedPermissions: [] },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/roles');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(roleName);
    await searchInput.press('Enter');

    await expect(page.locator('tr', { hasText: roleName })).toBeVisible();
  });

  test('Edit role', async ({ page }) => {
    const suffix = Date.now();
    const roleName = `E2E_Edit_${suffix}`;
    const updatedDisplay = `Updated Role ${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Role/Create', {
      data: { name: roleName, displayName: `Before Edit ${suffix}`, description: '', grantedPermissions: [] },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/roles');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(roleName);
    await searchInput.press('Enter');

    const row = page.locator('tr', { hasText: roleName });
    await expect(row).toBeVisible();
    await row.locator('button').first().click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.locator('#displayName').fill(updatedDisplay);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('tr', { hasText: roleName })).toContainText(updatedDisplay);
  });

  test('Delete role', async ({ page }) => {
    const suffix = Date.now();
    const roleName = `E2E_Del_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Role/Create', {
      data: { name: roleName, displayName: `Delete Role ${suffix}`, description: '', grantedPermissions: [] },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/roles');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(roleName);
    await searchInput.press('Enter');

    const row = page.locator('tr', { hasText: roleName });
    await expect(row).toBeVisible();
    await row.locator('button').last().click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.locator('tr', { hasText: roleName })).toBeHidden();
  });
});
