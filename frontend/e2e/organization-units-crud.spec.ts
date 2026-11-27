import { expect, test } from '@playwright/test';
import { createAuthedApi } from './helpers/api';
import { loginAsAdmin } from './helpers/auth';

test.describe('Organization Units Tree CRUD', () => {
  test('Create root department', async ({ page }) => {
    const suffix = Date.now();
    const rootName = `E2E_Root_${suffix}`;

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    await page.getByRole('button', { name: /add root/i }).click();
    const modal = page.getByRole('dialog', { name: /add root department/i });
    await expect(modal).toBeVisible();
    await modal.locator('#displayName').fill(rootName);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('.ant-tree-treenode', { hasText: rootName }).first()).toBeVisible();
  });

  test('Create child department', async ({ page }) => {
    const suffix = Date.now();
    const rootName = `E2E_Parent_${suffix}`;
    const childName = `E2E_Child_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
      data: { displayName: rootName },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const rootNode = page.locator('.ant-tree-treenode', { hasText: rootName }).first();
    await expect(rootNode).toBeVisible();
    await rootNode.hover();
    await rootNode.locator('button').nth(0).click();

    const modal = page.getByRole('dialog', { name: /add child department/i });
    await expect(modal).toBeVisible();
    await modal.locator('#displayName').fill(childName);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('.ant-tree-treenode', { hasText: childName }).first()).toBeVisible();
  });

  test('Edit department name', async ({ page }) => {
    const suffix = Date.now();
    const oldName = `E2E_OldOU_${suffix}`;
    const newName = `E2E_NewOU_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
      data: { displayName: oldName },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: oldName }).first();
    await expect(node).toBeVisible();
    await node.hover();
    await node.locator('button').nth(1).click();

    const modal = page.getByRole('dialog', { name: new RegExp(`Edit "${oldName}"`, 'i') });
    await expect(modal).toBeVisible();
    await modal.locator('#displayName').fill(newName);
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    await expect(page.locator('.ant-tree-treenode', { hasText: newName }).first()).toBeVisible();
  });

  test('Add member to department', async ({ page }) => {
    const suffix = Date.now();
    const ouName = `E2E_AddMem_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
      data: { displayName: ouName },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: ouName }).first();
    await node.click();

    await page.getByRole('button', { name: /add members/i }).click();
    const modal = page.getByRole('dialog', { name: /add members to/i });
    await expect(modal).toBeVisible();
    await expect(modal.locator('.ant-checkbox-wrapper').first()).toBeVisible();
    await modal.locator('.ant-checkbox-wrapper').first().click();
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    const membersTab = page.getByRole('tabpanel', { name: /members/i });
    await expect(membersTab.locator('.ant-table-tbody tr.ant-table-row').first()).toBeVisible();
  });

  test('Remove member from department', async ({ page }) => {
    const suffix = Date.now();
    const ouName = `E2E_RemMem_${suffix}`;
    const api = await createAuthedApi();

    const ou = await (
      await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
        data: { displayName: ouName },
      })
    ).json();
    const usersRes = await (await api.get('/api/services/app/User/GetAll', { params: { maxResultCount: 1 } })).json();
    const firstUserId = usersRes.result.items[0].id;
    await api.post('/api/services/app/OrganizationUnit/AddUsersToOrganizationUnit', {
      data: { organizationUnitId: ou.result.id, userIds: [firstUserId] },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: ouName }).first();
    await node.click();

    const membersTab = page.getByRole('tabpanel', { name: /members/i });
    const row = membersTab.locator('.ant-table-tbody tr.ant-table-row').first();
    await expect(row).toBeVisible();
    await row.locator('button').click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.getByText('Members (0)')).toBeVisible();
  });

  test('Add role to department', async ({ page }) => {
    const suffix = Date.now();
    const ouName = `E2E_AddRole_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
      data: { displayName: ouName },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: ouName }).first();
    await node.click();

    await page.getByRole('tab', { name: /roles/i }).click();
    await page.getByRole('button', { name: /add roles/i }).click();

    const modal = page.getByRole('dialog', { name: /add roles to/i });
    await expect(modal).toBeVisible();
    await expect(modal.locator('.ant-checkbox-wrapper').first()).toBeVisible();
    await modal.locator('.ant-checkbox-wrapper').first().click();
    await modal.locator('.ant-modal-footer .ant-btn-primary').click();
    await expect(modal).toBeHidden();

    const rolesTab = page.getByRole('tabpanel', { name: /roles/i });
    await expect(rolesTab.locator('.ant-table-tbody tr.ant-table-row').first()).toBeVisible();
  });

  test('Remove role from department', async ({ page }) => {
    const suffix = Date.now();
    const ouName = `E2E_RemRole_${suffix}`;
    const api = await createAuthedApi();

    const ou = await (
      await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
        data: { displayName: ouName },
      })
    ).json();
    const rolesRes = await (await api.get('/api/services/app/Role/GetAll', { params: { maxResultCount: 1 } })).json();
    const firstRoleId = rolesRes.result.items[0].id;
    await api.post('/api/services/app/OrganizationUnit/AddRolesToOrganizationUnit', {
      data: { organizationUnitId: ou.result.id, roleIds: [firstRoleId] },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: ouName }).first();
    await node.click();

    await page.getByRole('tab', { name: /roles/i }).click();
    const rolesTab = page.getByRole('tabpanel', { name: /roles/i });
    const row = rolesTab.locator('.ant-table-tbody tr.ant-table-row').first();
    await expect(row).toBeVisible();
    await row.locator('button').click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.getByText('Roles (0)')).toBeVisible();
  });

  test('Delete department', async ({ page }) => {
    const suffix = Date.now();
    const ouName = `E2E_DelOU_${suffix}`;
    const api = await createAuthedApi();

    await api.post('/api/services/app/OrganizationUnit/CreateOrganizationUnit', {
      data: { displayName: ouName },
    });
    await api.dispose();

    await loginAsAdmin(page);
    await page.goto('/organization-units');

    const node = page.locator('.ant-tree-treenode', { hasText: ouName }).first();
    await expect(node).toBeVisible();
    await node.hover();
    await node.locator('button').last().click();
    await page.locator('.ant-popconfirm .ant-btn-dangerous').click();

    await expect(page.locator('.ant-tree-treenode', { hasText: ouName })).toBeHidden();
  });
});
