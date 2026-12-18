import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const resources = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', name + '.json'), 'utf8'));
const core = resources('core');
const texts = resources('platform-messages');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const row = {
  id: '8b324b08-46c1-47bb-8f5c-2472e220b348',
  type: 'email',
  templateId: 'user-invitation',
  language: 'en',
  recipient: 'fixture@example.test',
  subject: 'Fixture delivery',
  startedOnUtc: '2026-11-13T10:00:00Z',
  completedOnUtc: '2026-11-13T10:00:01Z',
  durationMs: 1000,
  status: 'accepted',
  phase: 'accepted',
  cause: null,
  smtpStatusCode: 250,
  correlationId: null,
  snapshotTruncated: false,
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
      await context.addCookies([
        { name: 'i18next', value: language, url: origin },
        { name: 'currentMode', value: viewport.width === 900 ? 'dark' : 'light', url: origin },
      ]);
      const errors = [];
      await context.route('**/api/**', async (route) => {
        const url = new URL(route.request().url());
        const endpoint = url.pathname;
        let status = 200;
        let body = {};
        if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
          body = {
            isAuthenticated: true,
            user: {
              ...sessionFixture,
              roles: ['admin'],
              permissions: ['MessageLogs:View', 'MessageLogs:Export'],
              companies: [
                { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' },
              ],
            },
          };
        } else if (endpoint.endsWith('/runtime')) {
          body = {
            tenantId: sessionFixture.tenantId,
            companyId: 1,
            defaultLanguage: language,
            catalogVersion: version,
            revision: 0,
            overrides: [],
          };
        } else if (endpoint.endsWith('/csrf')) body = { requestToken: 'message-logs-fixture' };
        else if (endpoint.endsWith('/realtime-token')) status = 403;
        else if (endpoint.endsWith('/modules/accessible')) body = [];
        else if (endpoint.endsWith('/message-logs')) {
          const status = url.searchParams.get('status');
          const items = status && status !== row.status ? [] : [row];
          body = {
            items,
            totalCount: items.length,
            page: Number(url.searchParams.get('page')),
            pageSize: Number(url.searchParams.get('pageSize')),
          };
        } else if (endpoint.endsWith('/message-logs/' + row.id)) {
          body = {
            entry: row,
            snapshotHtml: '<p>Recorded text</p><a href="https://example.invalid">Details</a>',
          };
        } else if (endpoint.endsWith('/message-logs/export')) {
          assert.equal(url.searchParams.get('status'), 'accepted');
          await route.fulfill({
            status: 200,
            body: Buffer.from([80, 75, 3, 4]),
            headers: {
              'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Access-Control-Allow-Origin': origin,
              'Access-Control-Allow-Credentials': 'true',
            },
          });
          return;
        } else {
          status = 404;
          errors.push('Unexpected endpoint ' + endpoint);
        }
        await route.fulfill({ status, json: body });
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      const t = core[language];
      const label = (key) => texts[language]['messageLogs.' + key];
      try {
        await page.goto(origin + '/administration/message-logs');
        const workspace = page.getByTestId('company-message-logs');
        const grid = workspace.locator('erp-data-table');
        const result = grid.locator('[data-collection-row]');
        await expect(result).toHaveCount(1);
        await page.getByRole('button', { name: t['navigation.filter'], exact: true }).click();
        const filter = workspace.getByRole('combobox', { name: label('status'), exact: true });
        await filter.click();
        await page.getByRole('option', { name: label('statuses.failed'), exact: true }).click();
        await expect(result).toHaveCount(0);
        await filter.click();
        await page.getByRole('option', { name: label('statuses.accepted'), exact: true }).click();
        await expect(result).toHaveCount(1);
        await activateGridRowAction(page, result, label('details'), t['collections.rowActions']);
        const dialog = page.getByRole('dialog');
        const snapshot = dialog.frameLocator('iframe');
        await expect(snapshot.getByText('Recorded text')).toBeVisible();
        await expect(snapshot.locator('a[href]')).toHaveCount(0);
        await dialog.getByRole('button', { name: t['actions.close'], exact: true }).last().click();
        await page.getByRole('button', { name: t['views.cards'], exact: true }).click();
        await expect(workspace.locator('erp-card-list [data-collection-row]')).toHaveCount(1);
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: label('export'), exact: true }).click();
        assert.equal((await download).suggestedFilename(), 'message-logs.xlsx');
        assert.deepEqual(errors, []);
        console.log(`PASS company message logs ${language} ${viewport.width}×${viewport.height}`);
      } catch (error) {
        throw new Error(
          `${page.url()} ${errors.join(', ')} ${await page.locator('main').allTextContents()}`,
          { cause: error },
        );
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
