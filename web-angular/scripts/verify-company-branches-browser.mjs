import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-branches');
fs.mkdirSync(output, { recursive: true });
const resource = (scope) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', scope + '.json'), 'utf8'));
const core = resource('core');
const structure = resource('hr-org-structure');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = ['View', 'Create', 'Edit', 'Archive', 'Restore'].map(
  (action) => 'OrganizationalStructure:' + action,
);
const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };
const seed = {
  id: 1,
  resource: 'branches',
  code: 'CAI',
  nameEn: 'Cairo',
  nameAr: 'القاهرة',
  isDeleted: false,
  isOperationallyActive: true,
  isHeadquarters: true,
  timeZoneId: 'Africa/Cairo',
  email: 'branch@example.test',
  phone: null,
  openedOn: '2020-01-01',
  closedOn: null,
  managerId: 9,
};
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
      const rows = [{ ...seed }];
      const writes = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          let status = 200;
          let body = {};
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: { ...sessionFixture, roles: ['admin'], permissions, companies: [company] },
            };
          } else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'branch-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible')) {
            body = [
              {
                code: 'hr',
                name: 'HR',
                isDefault: true,
                submodules: [
                  {
                    code: 'basic-data',
                    name: 'Basic data',
                    entryPath: null,
                    requiredPermissions: [],
                  },
                ],
              },
            ];
          } else if (
            endpoint.endsWith('/organizational-structure/branches') &&
            request.method() === 'GET'
          ) {
            const state = url.searchParams.get('status');
            const search = url.searchParams.get('search')?.toLowerCase() ?? '';
            const items = rows.filter(
              (row) =>
                (state === 'all' || row.isDeleted === (state === 'archived')) &&
                (row.code.toLowerCase().includes(search) ||
                  row.nameEn.toLowerCase().includes(search)),
            );
            body = {
              items,
              metaData: {
                totalCount: items.length,
                totalPages: items.length ? 1 : 0,
                hasNext: false,
              },
            };
          } else if (endpoint.endsWith('/branches') && request.method() === 'POST') {
            assert.equal(request.headers()['x-erp-xsrf'], 'branch-fixture');
            const payload = request.postDataJSON();
            assert.equal(payload.code, 'ALX');
            body = { ...seed, ...payload, id: 2 };
            rows.push(body);
            status = 201;
            writes.push('create');
          } else if (endpoint.includes('/organizational-structure/branches/')) {
            const id = Number(endpoint.split('/')[5]);
            const branch = rows.find((row) => row.id === id);
            assert.ok(branch);
            body = branch;
            if (request.method() !== 'GET')
              assert.equal(request.headers()['x-erp-xsrf'], 'branch-fixture');
            if (request.method() === 'PUT') {
              const payload = request.postDataJSON();
              assert.equal(payload.managerId, 9);
              assert.equal(payload.isHeadquarters, false);
              Object.assign(branch, payload);
              writes.push('edit');
            } else if (request.method() === 'DELETE') {
              branch.isDeleted = true;
              status = 204;
              writes.push('archive');
            } else if (request.method() === 'POST' && endpoint.endsWith('/restore')) {
              branch.isDeleted = false;
              status = 204;
              writes.push('restore');
            }
          } else throw Error('Unexpected endpoint ' + endpoint);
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
      const text = (key) => structure[language]['organizationalStructure.' + key];
      const table = page.getByTestId('branches');
      const row = (code) => table.locator('[data-collection-row]').filter({ hasText: code });
      const act = (code, action) =>
        activateGridRowAction(page, row(code), t['actions.' + action], t['collections.rowActions']);
      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.administration'] })
          .click();
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: text('resources.branches') })
          .click();
        await expect(page).toHaveURL(origin + '/administration/branches');
        await expect(row('CAI')).toBeVisible();
        await page.locator('erp-page-header .primary-action button').click();
        const dialog = page.getByRole('dialog').last();
        const save = dialog.getByRole('button', { name: t['actions.save'], exact: true });
        await save.click();
        await expect(dialog.getByText(t['validation.required']).first()).toBeVisible();
        for (const [key, value] of Object.entries({
          code: 'ALX',
          nameEn: 'Alexandria',
          nameAr: 'الإسكندرية',
        })) {
          await dialog.getByRole('textbox', { name: text('fields.' + key) }).fill(value);
        }
        await save.click();
        await expect(dialog).toBeHidden();
        await act('CAI', 'edit');
        await dialog.getByRole('checkbox', { name: text('fields.headquarters') }).uncheck();
        await save.click();
        await expect(dialog).toBeHidden();
        await act('ALX', 'archive');
        await expect(dialog.getByText('Alexandria')).toBeVisible();
        await dialog.getByRole('button', { name: t['actions.archive'], exact: true }).click();
        await expect(row('ALX')).toHaveCount(0);
        await page.locator('erp-page-header erp-button.filter button').click();
        await table.getByRole('combobox', { name: text('fields.status') }).click();
        await page.getByRole('option', { name: text('status.archived'), exact: true }).click();
        await act('ALX', 'restore');
        await expect(dialog.getByText('Alexandria')).toBeVisible();
        await dialog.getByRole('button', { name: t['actions.restore'], exact: true }).click();
        await expect(row('ALX')).toHaveCount(0);
        await table.getByRole('combobox', { name: text('fields.status') }).click();
        await page.getByRole('option', { name: text('status.active'), exact: true }).click();
        await page.locator('erp-page-header [data-view=cards] button').click();
        await expect(table.locator('erp-card-list')).toContainText('ALX');
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-cards.png`),
        });
        assert.deepEqual(writes, ['create', 'edit', 'archive', 'restore']);
        assert.deepEqual(errors, []);
        console.log(`PASS branches ${language} ${viewport.width}×${viewport.height}`);
      } catch (error) {
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-failure.png`),
        });
        throw new Error(`Branches ${language} ${viewport.width}: ${errors.join(', ')}`, {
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
