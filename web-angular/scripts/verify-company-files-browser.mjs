import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const catalog = (name) =>
  JSON.parse(readFileSync(path.join(root, 'src/locales/generated', name + '.json'), 'utf8'));
const core = catalog('core');
const files = catalog('platform-files');
const version = readFileSync(
  path.join(root, 'src/app/platform/localization/catalog.generated.ts'),
  'utf8',
).match(/[a-f0-9]{64}/)[0];
const id = '88ad78a5-d05d-4d17-aeca-e0c53c95a431';
const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };
const seed = {
  id,
  fileName: 'test.txt',
  storedFileName: 'stored-test.txt',
  fileExtension: '.txt',
  contentType: 'text/plain',
  createdOn: '2026-11-13T00:00:00Z',
  isDeleted: false,
};
const browser = await chromium.launch();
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
      const rows = [{ ...seed }];
      const errors = [];
      let readOnly = false;
      let uploaded = 0;
      let deleted = 0;
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const endpoint = new URL(request.url()).pathname;
          let status = 200;
          let body = {};
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: {
                ...sessionFixture,
                roles: ['admin'],
                permissions: [],
                companies: [company],
                tenantReadOnly: readOnly,
              },
            };
          } else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'file-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint === '/api/v1/Files/GetAll') body = rows;
          else if (
            endpoint === '/api/v1/Files/Stream/' + id ||
            endpoint === '/api/v1/Files/Download/' + seed.storedFileName
          )
            return route.fulfill({
              status: 200,
              contentType: 'text/plain',
              body: 'Fixture text content',
            });
          else if (endpoint === '/api/v1/Files/UploadMany') {
            assert.equal(request.method(), 'POST');
            assert.equal(request.headers()['x-erp-xsrf'], 'file-fixture');
            assert.match(request.postData() ?? '', /name="files"; filename="new.txt"/);
            const newId = '4141f9b8-05c3-4773-b6df-220660cbb734';
            rows.push({
              ...seed,
              id: newId,
              fileName: 'new.txt',
              storedFileName: 'stored-new.txt',
            });
            body = [newId];
            uploaded++;
          } else if (endpoint === '/api/v1/Files/Delete/stored-new.txt') {
            assert.equal(request.method(), 'DELETE');
            assert.equal(request.headers()['x-erp-xsrf'], 'file-fixture');
            rows.pop();
            status = 204;
            deleted++;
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
      const text = (key) => files[language]['files.' + key];
      const workspace = page.getByTestId('files-workspace');
      const row = (name) => workspace.locator('[data-collection-row]').filter({ hasText: name });
      const act = (name, action) =>
        activateGridRowAction(page, row(name), text(action), t['collections.rowActions']);
      const dialog = page.getByRole('dialog').last();
      try {
        await page.goto(origin + '/files');
        await expect(row('test.txt')).toBeVisible();
        await act('test.txt', 'view');
        await expect(dialog.getByText('Fixture text content')).toBeVisible();
        const download = page.waitForEvent('download');
        await dialog.getByRole('button', { name: text('download'), exact: true }).click();
        assert.equal((await download).suggestedFilename(), 'test.txt');
        await dialog.getByRole('button', { name: t['actions.close'], exact: true }).click();
        await page.locator('erp-page-header .primary-action button').click();
        await dialog.locator('input[type=file]').setInputFiles({
          name: 'new.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from('New file'),
        });
        await expect(dialog.getByText('new.txt', { exact: true })).toBeVisible();
        await dialog.getByRole('button', { name: text('upload'), exact: true }).click();
        await expect(dialog).toBeHidden();
        await expect(row('new.txt')).toBeVisible();
        await act('new.txt', 'delete');
        await dialog.getByRole('button', { name: text('delete'), exact: true }).click();
        await expect(row('new.txt')).toHaveCount(0);
        await page.locator('erp-page-header [data-view=groups] button').click();
        await workspace.getByRole('combobox', { name: text('groupView') }).click();
        await page.getByRole('option', { name: text('group.documents'), exact: true }).click();
        await expect(workspace.locator('erp-card-list')).toContainText('test.txt');
        readOnly = true;
        await page.reload();
        await expect(row('test.txt')).toBeVisible();
        await expect(page.locator('erp-page-header .primary-action button')).toHaveCount(0);
        assert.equal(uploaded, 1);
        assert.equal(deleted, 1);
        assert.deepEqual(errors, []);
        console.log(
          'PASS company files ' + language + ' ' + viewport.width + '×' + viewport.height,
        );
      } catch (error) {
        throw new Error(errors.join(', '), { cause: error });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
