import { expect, test } from '@playwright/test';
import { createAuthedApi } from './helpers/api';
import { loginAsAdmin } from './helpers/auth';

test.describe('Users CRUD', () => {
  test('Create user', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_create_${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/users');

    await page.getByRole('button', { name: /create new user|new user/i }).click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    await modal.locator('#name').fill('Playwright');
    await modal.locator('#surname').fill('Creator');
    await modal.locator('#userName').fill(userName);
    await modal.locator('#emailAddress').fill(`${userName}@example.com`);
    await modal.locator('#password').fill('123qwe');
    await modal.locator('#confirmPassword').fill('123qwe');

    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    const searchInput = page.locator('.ant-input-search input');
    await searchInput.fill(userName);
    await searchInput.press('Enter');
    await expect(page.locator('tr', { hasText: userName })).toBeVisible();
  });

  test('Search user', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_search_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'Search',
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

    await expect(page.locator('tr', { hasText: userName })).toBeVisible();
  });

  test('Edit user', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_edit_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'BeforeEdit',
        surname: 'User',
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
    await row.locator('td').last().locator('button').first().click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await modal.locator('#name').fill('AfterEdit');
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('tr', { hasText: userName })).toContainText('AfterEdit User');
  });

  test('Delete user', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_del_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'Delete',
        surname: 'Me',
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
    await row.locator('button').last().click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.locator('tr', { hasText: userName })).toBeHidden();
  });

  test('Activate and deactivate user', async ({ page }) => {
    const suffix = Date.now();
    const userName = `e2e_act_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/User/Create', {
      data: {
        userName,
        name: 'Toggle',
        surname: 'Status',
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

    const toggle = row.locator('.ant-switch');
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
  });
});
