import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { userFixture, userPageFixture } from '../src/app/platform/users/user.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-roles');
fs.mkdirSync(output, { recursive: true });
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', name + '.json'), 'utf8'));
const core = read('core');
const auth = read('platform-auth');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'Roles:View',
  'Roles:Create',
  'Roles:Edit',
  'Roles:SetStatus',
  'RolePermissions:View',
  'RolePermissions:Edit',
  'Users:View',
  'UserPermissions:View',
  'UserPermissions:Edit',
];
const company = {
  id: 1,
  companyCode: 'TEST',
  nameEn: 'Fixture Company',
  nameAr: 'شركة اختبار',
  isActive: true,
};
const claims = [
  { displayValue: 'Users:View', moduleCode: 'platform', isSelected: true },
  { displayValue: 'Users:Edit', moduleCode: 'platform', isSelected: false },
];
const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 900, height: 640 },
      { width: 1440, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport,
        reducedMotion: 'reduce',
        ignoreHTTPSErrors: true,
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({
          i18next: language,
          currentMode: viewport.width === 900 ? 'dark' : 'light',
        }).map(([name, value]) => ({ name, value, url: origin })),
      );
      const rows = [
        { id: 'role-one', name: 'Auditor', isDeleted: false, isSystem: false, roleClaims: null },
        { id: 'role-system', name: 'admin', isDeleted: false, isSystem: true, roleClaims: null },
      ];
      const roleClaims = claims.map((claim) => ({ ...claim }));
      let direct = false;
      let revision = 7;
      let simulateConflict = true;
      const writes = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          let status = 200;
          let body = {};
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh'))
            body = {
              isAuthenticated: true,
              user: { ...sessionFixture, roles: ['admin'], permissions, companies: [company] },
            };
          else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'roles-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/roles/getAll')) body = rows;
          else if (endpoint.endsWith('/users/getCompanyOptions')) body = [company];
          else if (endpoint.endsWith('/users/getPage'))
            body = userPageFixture([{ ...userFixture, isDisabled: false }]);
          else if (endpoint.endsWith('/roles/getRoleClaims')) {
            body = { ...rows.find((row) => row.id === url.searchParams.get('roleId')), roleClaims };
          } else if (
            request.method() === 'GET' &&
            endpoint.endsWith('/user-permissions/' + userFixture.id)
          ) {
            body = {
              userId: userFixture.id,
              userName: userFixture.userName,
              companyId: 1,
              companyName: company.nameEn,
              revision,
              permissions: [
                {
                  permission: 'Users:Edit',
                  moduleCode: 'platform',
                  submoduleCode: 'Users',
                  isDirect: direct,
                  inheritedFrom: ['Auditor'],
                  isEffective: true,
                  canGrant: true,
                },
              ],
            };
          } else {
            assert.equal(request.headers()['x-erp-xsrf'], 'roles-fixture');
            status = 204;
            if (endpoint.endsWith('/roles/add')) {
              assert.equal(request.method(), 'POST');
              assert.deepEqual(request.postDataJSON(), { name: 'Reviewers' });
              body = { ...rows[0], id: 'role-new', name: 'Reviewers' };
              rows.push(body);
              status = 201;
              writes.push('create');
            } else if (endpoint.endsWith('/roles/update')) {
              assert.equal(request.method(), 'PUT');
              assert.deepEqual(request.postDataJSON(), { id: 'role-new', name: 'Review Team' });
              rows[2].name = 'Review Team';
              writes.push('rename');
            } else if (endpoint.endsWith('/roles/toggle/role-new')) {
              assert.equal(request.method(), 'PUT');
              rows[2].isDeleted = !rows[2].isDeleted;
              writes.push(rows[2].isDeleted ? 'archive' : 'restore');
            } else if (endpoint.endsWith('/roles/updateRoleClaims')) {
              assert.equal(request.method(), 'PUT');
              assert.equal(request.postDataJSON().id, 'role-one');
              assert.equal(request.postDataJSON().roleClaims[1].isSelected, true);
              roleClaims[1].isSelected = true;
              writes.push('role-permissions');
            } else if (endpoint.endsWith('/user-permissions/' + userFixture.id)) {
              assert.equal(request.method(), 'PUT');
              assert.deepEqual(request.postDataJSON(), {
                permissions: ['Users:Edit'],
                expectedRevision: revision,
              });
              if (simulateConflict) {
                simulateConflict = false;
                revision++;
                status = 409;
                writes.push('conflict');
              } else {
                direct = true;
                revision++;
                writes.push('user-permissions');
              }
            } else throw new Error('Unexpected endpoint ' + endpoint);
          }
          await route.fulfill({
            status,
            contentType: 'application/json',
            body: status === 204 ? '' : JSON.stringify(body),
          });
        } catch (error) {
          errors.push(String(error));
          await route.abort().catch(() => {});
        }
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      const t = core[language];
      const a = auth[language];
      const roleGrid = page.getByTestId('company-roles');
      const row = (grid, name) =>
        grid.locator('[data-collection-row]').filter({ hasText: name }).first();
      const act = (record, label) =>
        activateGridRowAction(page, record, label, t['collections.rowActions']);
      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.administration'] })
          .click();
        await page.locator('erp-launcher-tile a').filter({ hasText: t['menu.roles'] }).click();
        await expect(row(roleGrid, 'Auditor')).toBeVisible();
        await page.locator('erp-page-header .primary-action button').click();
        const dialog = page.getByRole('dialog').last();
        const save = dialog.getByRole('button', { name: t['actions.save'], exact: true });
        await save.click();
        await expect(dialog.getByText(t['validation.required']).first()).toBeVisible();
        await dialog.getByRole('textbox').fill('Reviewers');
        await save.click();
        await expect(dialog).toBeHidden();
        await act(row(roleGrid, 'Reviewers'), t['actions.edit']);
        await dialog.getByRole('textbox').fill('Review Team');
        await save.click();
        await expect(dialog).toBeHidden();
        const created = row(roleGrid, 'Review Team');
        for (const action of ['archive', 'restore']) {
          await act(created, t['actions.' + action]);
          const confirm = page.getByRole('dialog').last();
          await confirm.getByRole('button', { name: t['actions.' + action], exact: true }).click();
          await expect(confirm).toBeHidden();
        }
        await act(row(roleGrid, 'admin'), a['roles.viewPermissions']);
        await expect(page.getByText(a['roles.systemRoleReadOnly'])).toBeVisible();
        await expect(
          page.getByRole('button', { name: t['actions.save'], exact: true }),
        ).toHaveCount(0);
        await page.getByRole('button', { name: t['actions.back'], exact: true }).click();
        await act(row(roleGrid, 'Auditor'), a['roles.managePermissions']);
        const edit = page.getByRole('checkbox', {
          name: a['roles.permissionActions.Edit'],
          exact: true,
        });
        await edit.check();
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-claims.png`),
        });
        await page.getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect.poll(() => writes.includes('role-permissions')).toBe(true);
        await expect(edit).toBeChecked();

        await page.goto(origin + '/administration/users');
        await act(row(page.getByTestId('users'), userFixture.email), a['userPermissions.title']);
        const directGrant = page.getByRole('checkbox', {
          name: a['roles.permissionActions.Edit'],
          exact: true,
        });
        await expect(directGrant).not.toBeChecked();
        await expect(page.getByText(/Auditor/)).toBeVisible();
        await directGrant.check();
        const saveUser = page.getByRole('button', { name: t['actions.save'], exact: true });
        await saveUser.click();
        await expect(page.getByText(a['userPermissions.saveFailed'])).toBeVisible();
        await expect(directGrant).toBeChecked();
        await page.getByRole('button', { name: a['userPermissions.reload'], exact: true }).click();
        await page
          .getByRole('dialog')
          .last()
          .getByRole('button', { name: a['userPermissions.reload'], exact: true })
          .click();
        await expect(directGrant).not.toBeChecked();
        await directGrant.check();
        await saveUser.click();
        await expect.poll(() => writes.includes('user-permissions')).toBe(true);
        await expect(directGrant).toBeChecked();
        assert.deepEqual(writes, [
          'create',
          'rename',
          'archive',
          'restore',
          'role-permissions',
          'conflict',
          'user-permissions',
        ]);
        assert.deepEqual(errors, []);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        );
        console.log(`PASS roles ${language} ${viewport.width}×${viewport.height}`);
      } catch (error) {
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-failure.png`),
        });
        throw new Error(`Roles ${language} ${viewport.width}: ${errors.join(', ')}`, {
          cause: error,
        });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
