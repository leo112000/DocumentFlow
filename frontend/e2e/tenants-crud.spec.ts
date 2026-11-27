import { expect, test } from '@playwright/test';
import { createAuthedApi } from './helpers/api';
import { loginAsAdmin } from './helpers/auth';

test.describe('Tenants CRUD', () => {
  test('Create tenant', async ({ page }) => {
    const suffix = Date.now();
    const tenancyName = `e2e_cr_${suffix}`;
    const tenantName = `E2E Create Tenant ${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/tenants');

    await page.getByRole('button', { name: /create new tenant|new tenant/i }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    await modal.locator('#tenancyName').fill(tenancyName);
    await modal.locator('#name').fill(tenantName);
    await modal.locator('#adminEmailAddress').fill(`admin_${suffix}@example.com`);

    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(tenancyName);
    await searchInput.press('Enter');
    await expect(page.locator('tr', { hasText: tenancyName })).toBeVisible();
  });

  test('Search tenant', async ({ page }) => {
    const suffix = Date.now();
    const tenancyName = `e2e_sr_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Tenant/Create', {
      data: { tenancyName, name: `Search Tenant ${suffix}`, adminEmailAddress: `s_${suffix}@example.com`, isActive: true },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/tenants');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(tenancyName);
    await searchInput.press('Enter');
    await expect(page.locator('tr', { hasText: tenancyName })).toBeVisible();
  });

  test('Edit tenant', async ({ page }) => {
    const suffix = Date.now();
    const tenancyName = `e2e_ed_${suffix}`;
    const updatedName = `Updated Tenant ${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Tenant/Create', {
      data: { tenancyName, name: `Before Edit ${suffix}`, adminEmailAddress: `e_${suffix}@example.com`, isActive: true },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/tenants');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(tenancyName);
    await searchInput.press('Enter');

    const row = page.locator('tr', { hasText: tenancyName });
    await expect(row).toBeVisible();
    await row.locator('button').first().click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.locator('#name').fill(updatedName);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('tr', { hasText: tenancyName })).toContainText(updatedName);
  });

  test('Delete tenant', async ({ page }) => {
    const suffix = Date.now();
    const tenancyName = `e2e_dl_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/Tenant/Create', {
      data: { tenancyName, name: `Delete Tenant ${suffix}`, adminEmailAddress: `d_${suffix}@example.com`, isActive: true },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/tenants');

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(tenancyName);
    await searchInput.press('Enter');

    const row = page.locator('tr', { hasText: tenancyName });
    await expect(row).toBeVisible();
    await row.locator('button').last().click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.locator('tr', { hasText: tenancyName })).toBeHidden();
  });
});
