import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { utils, write } from 'xlsx';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-address-types');
fs.mkdirSync(output, { recursive: true });
const resource = (scope) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', scope + '.json'), 'utf8'));
const core = resource('core');
const labels = resource('reference-address-types');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };
const permissions = ['View', 'Create', 'Edit', 'Archive', 'Restore']
  .map((action) => 'AddressTypes:' + action)
  .concat('CrystalReports:View');
const id = '88ad78a5-d05d-4d17-aeca-e0c53c95a431';
const record = {
  id: 1,
  nameEn: 'Home address',
  nameAr: 'عنوان المنزل',
  addressesCount: 2,
  createdOn: '2026-11-13T00:00:00Z',
  updatedOn: null,
  isDeleted: false,
};
const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
const workbook = utils.book_new();
utils.book_append_sheet(
  workbook,
  utils.aoa_to_sheet([
    ['nameAr', 'nameEn'],
    ['مراسلات', 'Mailing address'],
    ['مراسلات', 'Duplicate address'],
  ]),
  'Import',
);
const importFile = Buffer.from(write(workbook, { type: 'buffer', bookType: 'xlsx' }));
const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 1440, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport,
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({
          i18next: language,
          currentMode: viewport.width === 844 ? 'dark' : 'light',
        }).map(([name, value]) => ({ name, value, url: origin })),
      );
      const rows = [
        { ...record },
        ...Array.from({ length: 10 }, (_, index) => ({
          ...record,
          id: index + 10,
          nameEn: 'Fixture address ' + (index + 1),
          nameAr: 'عنوان اختبار ' + (index + 1),
        })),
      ];
      const writes = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        try {
          const req = route.request();
          const url = new URL(req.url());
          const method = req.method();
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
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'address-types-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible'))
            body = [
              {
                code: 'reporting',
                name: 'Reporting',
                isDefault: false,
                submodules: [
                  {
                    code: 'analytics',
                    name: 'Analytics',
                    entryPath: null,
                    requiredPermissions: [],
                  },
                ],
              },
            ];
          else if (endpoint === '/api/v1/addresstypes' && method === 'GET') {
            const state = url.searchParams.get('status');
            const items = rows.filter(
              (row) => state === 'all' || row.isDeleted === (state === 'archived'),
            );
            const size = Number(url.searchParams.get('pageSize'));
            const start = (Number(url.searchParams.get('pageNumber')) - 1) * size;
            body = {
              items: items.slice(start, start + size),
              metaData: {
                totalCount: items.length,
                totalPages: Math.ceil(items.length / size),
                hasNext: start + size < items.length,
              },
            };
          } else if (endpoint.startsWith('/api/v1/addresstypes')) {
            if (method !== 'GET')
              assert.equal(req.headers()['x-erp-xsrf'], 'address-types-fixture');
            if (endpoint.endsWith('/bulk')) {
              const payload = req.postDataJSON();
              assert.deepEqual(payload, {
                addressTypes: [{ nameAr: 'مراسلات', nameEn: 'Mailing address' }],
              });
              rows.unshift({ ...record, ...payload.addressTypes[0], id: 3 });
              body = { createdCount: 1 };
              status = 201;
              writes.push('import');
            } else if (endpoint.endsWith('/bulk-archive')) {
              const { ids } = req.postDataJSON();
              assert.deepEqual(ids, [2]);
              rows.find((row) => row.id === 2).isDeleted = true;
              body = { archivedCount: 1 };
              writes.push('bulkArchive');
            } else if (endpoint === '/api/v1/addresstypes' && method === 'POST') {
              body = { ...record, ...req.postDataJSON(), id: 2 };
              rows.unshift(body);
              status = 201;
              writes.push('create');
            } else {
              const row = rows.find((item) => item.id === Number(endpoint.split('/')[4]));
              assert.ok(row);
              body = row;
              if (method === 'PUT') {
                Object.assign(row, req.postDataJSON());
                writes.push('edit');
              } else if (method === 'DELETE' || endpoint.endsWith('/restore')) {
                row.isDeleted = method === 'DELETE';
                status = 204;
                writes.push(method === 'DELETE' ? 'archive' : 'restore');
              }
            }
          } else if (endpoint === '/api/v1/crystal-reports') {
            assert.equal(url.searchParams.get('entityKey'), 'addresstypes');
            body = [
              {
                id,
                entityKey: 'addresstypes',
                displayName: 'Address report',
                summaryTitle: 'تقرير العناوين',
                summarySubject: null,
                isPublished: true,
                isArchived: false,
              },
            ];
          } else if (endpoint === '/api/v1/crystal-reports/' + id + '/render') {
            assert.equal(req.headers()['x-erp-xsrf'], 'address-types-fixture');
            assert.equal(req.postDataJSON().language, language);
            return route.fulfill({ status: 200, contentType: 'application/pdf', body: pdf });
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
      const text = (key) => labels[language]['addressTypes.' + key];
      const workspace = page.getByTestId('address-types');
      const row = (name) => workspace.locator('[data-collection-row]').filter({ hasText: name });
      const act = (name, action) =>
        activateGridRowAction(page, row(name), t['actions.' + action], t['collections.rowActions']);
      const view = (name) =>
        page.locator('erp-page-header [data-view=' + name + '] button').click();
      try {
        await page.goto(origin + '/basic-data/address-types');
        await expect(row('Home address')).toBeVisible();
        const footer = workspace.locator('erp-collection-footer');
        await footer.getByRole('button', { name: t['pagination.goToLastRecord'] }).click();
        await expect(row('Fixture address 10')).toBeVisible();
        await expect(
          footer.getByRole('button', { name: t['pagination.goToLastRecord'] }),
        ).toBeDisabled();
        await footer.getByRole('button', { name: t['pagination.goToFirstRecord'] }).click();
        await expect(row('Home address')).toBeVisible();
        await page.screenshot({
          path: path.join(output, language + '-' + viewport.width + '-grid.png'),
        });
        await page.locator('erp-page-header .primary-action button').click();
        const dialog = page.getByRole('dialog').last();
        const save = dialog.getByRole('button', { name: t['actions.save'], exact: true });
        await save.click();
        await expect(dialog.getByText(t['validation.required']).first()).toBeVisible();
        await dialog.getByRole('textbox', { name: t['general.nameAr'] }).fill('عنوان عمل');
        await dialog.getByRole('textbox', { name: t['general.nameEn'] }).fill('Office address');
        await save.click();
        await expect(dialog).toBeHidden();
        await act('Office address', 'edit');
        await dialog.getByRole('textbox', { name: t['general.nameEn'] }).fill('Work address');
        await save.click();
        await expect(dialog).toBeHidden();
        await expect(row('Work address')).toBeVisible();
        await row('Work address').getByRole('checkbox').check();
        await page
          .locator('erp-page-header')
          .getByRole('button', { name: text('bulkArchiveAction') })
          .click();
        await dialog.getByRole('button', { name: t['actions.archive'], exact: true }).click();
        await expect(row('Work address')).toHaveCount(0);
        await page.locator('erp-page-header erp-button.filter button').click();
        await workspace.getByRole('combobox', { name: text('status.label') }).click();
        await page.getByRole('option', { name: text('status.archived'), exact: true }).click();
        await act('Work address', 'restore');
        await expect(
          dialog.getByText(language === 'ar' ? 'عنوان عمل' : 'Work address'),
        ).toBeVisible();
        await dialog.getByRole('button', { name: t['actions.restore'], exact: true }).click();
        await expect(row('Work address')).toHaveCount(0);
        await workspace.getByRole('combobox', { name: text('status.label') }).click();
        await page.getByRole('option', { name: text('status.active'), exact: true }).click();
        await view('cards');
        await expect(workspace.locator('erp-card-list')).toContainText('Work address');
        await view('chart');
        await expect(workspace.locator('erp-collection-chart-view')).toContainText(
          text('charts.byInitialLetter'),
        );
        await view('report');
        await expect(workspace.locator('erp-pdf-viewer')).toBeVisible();
        await expect(
          page.locator('erp-page-header').getByRole('link', { name: t['reports.openPdf'] }),
        ).toBeVisible();
        await view('import');
        await expect(workspace.locator('erp-spreadsheet-import-panel')).toBeVisible();
        await expect(
          page
            .locator('erp-page-header')
            .getByRole('button', { name: t['imports.downloadTemplate'] }),
        ).toBeVisible();
        await page.screenshot({
          path: path.join(output, language + '-' + viewport.width + '-import.png'),
        });
        const chooser = page.waitForEvent('filechooser');
        await page.getByTestId('import-choose').getByRole('button').click();
        await (
          await chooser
        ).setFiles({
          name: 'address-types.xlsx',
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          buffer: importFile,
        });
        await expect(workspace.getByText(text('import.duplicateInFile'))).toBeVisible();
        await page.getByTestId('import-submit').getByRole('button').click();
        await expect(
          workspace.getByText(text('import.importSuccess').replace('{{count}}', '1')),
        ).toBeVisible();
        assert.deepEqual(writes, ['create', 'edit', 'bulkArchive', 'restore', 'import']);
        assert.deepEqual(errors, []);
        console.log(
          'PASS address types ' + language + ' ' + viewport.width + '×' + viewport.height,
        );
      } catch (error) {
        await page.screenshot({
          path: path.join(output, language + '-' + viewport.width + '-failure.png'),
        });
        throw new Error(errors.join(', '), { cause: error });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
