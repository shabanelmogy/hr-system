import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { userFixture, userPageFixture } from '../src/app/platform/users/user.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

/** Company Users page: list, create, status, archive/restore, EN/AR, 390/1440 (fixture API). */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-users');
fs.mkdirSync(output, { recursive: true });
const resource = (scope) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/locales/generated/${scope}.json`), 'utf8'));
const core = resource('core'),
  auth = resource('platform-auth');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'Users:View',
  'Users:Create',
  'Users:Edit',
  'Users:ResetPassword',
  'Users:SetStatus',
  'Users:Unlock',
  'Users:Archive',
  'Users:Restore',
  'Roles:View',
];
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const language of ['en', 'ar'])
    for (const width of [390, 1440]) {
      const context = await browser.newContext({
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
        viewport: { width, height: 844 },
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({ i18next: language, currentMode: 'light', themePalette: 'green' }).map(
          ([name, value]) => ({ name, value, url: origin }),
        ),
      );
      const rows = [
        { ...userFixture },
        {
          ...userFixture,
          id: 'user-2',
          firstName: 'Omar',
          lastName: 'Adel',
          userName: 'omar',
          email: 'omar@example.test',
          isDisabled: true,
          roles: ['user'],
          companyIds: [1],
          defaultCompanyId: 1,
        },
        {
          ...userFixture,
          id: 'user-3',
          firstName: 'Lina',
          lastName: 'Saleh',
          userName: 'lina',
          email: 'lina@example.test',
          isLocked: true,
          companyIds: [1],
          defaultCompanyId: 1,
        },
        {
          ...userFixture,
          id: 'user-4',
          firstName: 'Old',
          lastName: 'Account',
          userName: 'old',
          email: 'old@example.test',
          lifecycleStatus: 'archived',
          archivedOn: '2026-10-01T10:00:00Z',
          archiveReason: 'Left',
        },
      ];
      const writes = [],
        errors = [],
        unknown = new Set();
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request(),
            url = new URL(request.url()),
            endpoint = url.pathname;
          assert.equal(url.origin, api);
          let body = {},
            status = 200;
          const id = endpoint.split('/').at(-1);
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh'))
            body = {
              isAuthenticated: true,
              user: {
                ...sessionFixture,
                userId: 'actor',
                roles: ['admin'],
                permissions,
                companies: [
                  { id: 1, companyCode: 'TEST', nameAr: 'شركة اختبار', nameEn: 'Fixture Company' },
                ],
              },
            };
          else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'users-token' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/users/getPage')) {
            const archived = url.searchParams.get('includeArchived') === 'true';
            const search = (url.searchParams.get('searchValue') ?? '').toLowerCase();
            const items = rows.filter(
              (row) =>
                (archived || row.lifecycleStatus === 'active') &&
                (!search || (row.firstName + row.email).toLowerCase().includes(search)),
            );
            body = userPageFixture(items);
          } else if (endpoint.endsWith('/users/getCompanyOptions'))
            body = [
              { id: 1, nameAr: 'شركة اختبار', nameEn: 'Fixture Company', isActive: true },
              { id: 2, nameAr: 'فرع', nameEn: 'Branch Company', isActive: true },
            ];
          else if (endpoint.endsWith('/roles/getAll'))
            body = [
              { id: 'r1', name: 'admin', isDeleted: false, roleClaims: null, isSystem: true },
              { id: 'r2', name: 'user', isDeleted: false, roleClaims: null, isSystem: false },
            ];
          else if (endpoint.endsWith('/users/add')) {
            assert.equal(request.headers()['x-erp-xsrf'], 'users-token');
            const payload = request.postDataJSON();
            assert.deepEqual(payload.roles, ['user']);
            assert.deepEqual(payload.companyIds, [1]);
            assert.equal(payload.defaultCompanyId, 1);
            assert.equal(payload.password, 'Strong#123');
            body = { ...userFixture, ...payload, id: 'user-new' };
            delete body.password;
            rows.push(body);
            status = 201;
            writes.push('create');
          } else if (endpoint.includes('/users/toggle/')) {
            const row = rows.find((item) => item.id === id);
            row.isDisabled = !row.isDisabled;
            status = 204;
            writes.push('toggle');
          } else if (endpoint.includes('/users/archive/')) {
            assert.equal(request.method(), 'POST');
            assert.equal(request.postDataJSON().reason, 'Left the company');
            Object.assign(
              rows.find((item) => item.id === id),
              {
                lifecycleStatus: 'archived',
                archiveReason: 'Left the company',
                archivedOn: '2026-11-13T09:00:00Z',
              },
            );
            status = 204;
            writes.push('archive');
          } else if (endpoint.includes('/users/restore/')) {
            Object.assign(
              rows.find((item) => item.id === id),
              { lifecycleStatus: 'active', archiveReason: null, archivedOn: null },
            );
            status = 204;
            writes.push('restore');
          } else {
            unknown.add(request.method() + ' ' + endpoint);
            status = 404;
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
      const text = core[language],
        labels = auth[language];
      const caption = (key) => labels['users.' + key];
      const workspace = page.locator('[data-testid=users]');
      const row = (name) =>
        workspace.locator('[data-collection-row]').filter({ hasText: name }).first();
      let stage = 'load';
      try {
        // Same entry as web-next: Modules launcher -> Administration -> Users.
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: text['menu.administration'] })
          .click();
        await expect(page).toHaveURL(origin + '/apps/administration');
        await page.locator('erp-launcher-tile a').filter({ hasText: text['menu.users'] }).click();
        await expect(page).toHaveURL(origin + '/administration/users');
        await expect(workspace).toHaveAttribute('data-kind', 'ready', { timeout: 60000 });
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(3);
        if (width < 600)
          await expect(page.locator('[data-testid=workspace-page-title]')).toHaveText(
            caption('title'),
          );
        else await expect(page.locator('erp-page-header h1')).toHaveText(caption('title'));
        await page.screenshot({ path: path.join(output, `${language}-${width}-list.png`) });

        stage = 'create';
        await page.locator('erp-page-header .primary-action button').click();
        const dialog = page.getByRole('dialog', { name: caption('add'), exact: true });
        await expect(dialog).toBeVisible();
        const save = dialog.getByRole('button', { name: text['actions.save'], exact: true });
        await save.click();
        await expect(dialog.getByText(text['validation.required']).first()).toBeVisible();
        const box = (key) =>
          dialog.getByRole('textbox', { name: caption(key), exact: false }).first();
        await box('firstName').fill('Huda');
        await box('lastName').fill('Nasser');
        await box('userName').fill('huda');
        await box('email').fill('huda@example.test');
        const choose = async (index, label) => {
          const combobox = dialog
            .locator('erp-multi-reference-field')
            .nth(index)
            .getByRole('combobox');
          await combobox.press('ArrowDown');
          await page.getByRole('option', { name: label, exact: true }).click();
          await combobox.press('Escape');
          await expect(page.locator('.p-multiselect-overlay')).toHaveCount(0);
        };
        await choose(0, 'user');
        await choose(1, language === 'ar' ? 'شركة اختبار' : 'Fixture Company');
        await dialog.locator('input[type=password]').nth(0).fill('Strong#123');
        await dialog.locator('input[type=password]').nth(1).fill('Strong#123');
        await page.screenshot({ path: path.join(output, `${language}-${width}-form.png`) });
        await save.click();
        await expect(dialog).toBeHidden();
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(4);

        stage = 'toggle';
        await activateGridRowAction(
          page,
          row('Omar'),
          text['actions.enable'],
          text['collections.rowActions'],
        );
        const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
        await confirm.getByRole('button', { name: text['actions.enable'], exact: true }).click();
        await expect.poll(() => writes.includes('toggle')).toBe(true);

        stage = 'archive';
        await activateGridRowAction(
          page,
          row('Lina'),
          text['actions.archive'],
          text['collections.rowActions'],
        );
        const archive = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
        await archive.getByRole('button', { name: text['actions.archive'], exact: true }).click();
        await expect(archive.getByText(text['validation.required']).first()).toBeVisible();
        await archive.getByRole('textbox').fill('Left the company');
        await page.screenshot({ path: path.join(output, `${language}-${width}-archive.png`) });
        await archive.getByRole('button', { name: text['actions.archive'], exact: true }).click();
        await expect.poll(() => writes.includes('archive')).toBe(true);
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(3);

        stage = 'restore';
        await page.locator('[data-testid=user-lifecycle]').getByRole('combobox').click();
        await page.getByRole('option', { name: caption('includeArchived'), exact: true }).click();
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(5);
        await activateGridRowAction(
          page,
          row('Lina'),
          text['actions.restore'],
          text['collections.rowActions'],
        );
        const restore = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
        await restore.getByRole('button', { name: text['actions.restore'], exact: true }).click();
        await expect.poll(() => writes.includes('restore')).toBe(true);

        assert.deepEqual(errors, []);
        results.push({ language, width, writes, unknown: [...unknown] });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${language}-${width}-failure.png`) });
        throw Error(`Users ${language}/${width} at ${stage}: ${error}\n${errors.join('\n')}`, {
          cause: error,
        });
      } finally {
        await context.close();
      }
      console.log(`Users passed ${language}/${width}`);
    }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
