import { expect, type Page } from '@playwright/test';

export async function loginAs(page: Page, username: string, password = '123qwe') {
  await page.goto('/user/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
}

export async function loginAsAdmin(page: Page) {
  await loginAs(page, 'admin', '123qwe');
}
