import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { utils, write } from 'xlsx';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import {
  auditFixture,
  auditDetailFixture,
} from '../src/app/platform/system-audit/audit.fixture.ts';
import { systemErrorLogDetailFixture } from '../src/app/platform/system-error-logs/error-log.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-audit-errors');
fs.mkdirSync(output, { recursive: true });
const resources = (scope) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', scope + '.json'), 'utf8'));
const core = resources('core');
const tools = resources('platform-advanced-tools');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };
const workbook = utils.book_new();
utils.book_append_sheet(workbook, utils.json_to_sheet([{ summary: 'Company error' }]), 'Errors');
const xlsx = Buffer.from(write(workbook, { type: 'buffer', bookType: 'xlsx' }));
const smoke = process.argv.includes('--smoke');
const browser = await chromium.launch({ headless: true });
try {
  for (const language of smoke ? ['en'] : ['en', 'ar']) {
    for (const viewport of smoke
      ? [{ width: 1440, height: 900 }]
      : [
          { width: 390, height: 740 },
          { width: 900, height: 640 },
          { width: 1440, height: 900 },
          { width: 844, height: 390 },
        ]) {
      const context = await browser.newContext({
        viewport,
        reducedMotion: 'reduce',
        ignoreHTTPSErrors: true,
        permissions: ['clipboard-read', 'clipboard-write'],
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({
          i18next: language,
          currentMode: viewport.width === 900 ? 'dark' : 'light',
        }).map(([name, value]) => ({ name, value, url: origin })),
      );
      const errors = [];
      const requests = [];
      let detailed = true;
      const t = core[language];
      const a = (key) => t['auditLog.' + key];
      const e = (key) => tools[language]['errorLogs.' + key];
      const entries = Array.from({ length: 27 }, (_, index) => ({
        ...systemErrorLogDetailFixture.entry,
        id: '2b92450e-c383-feee-339f-' + String(index + 1).padStart(12, '0'),
        summary: 'Company error ' + (index + 1),
        ipAddress: null,
      }));
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          assert.equal(request.method(), 'GET');
          let body = {};
          let status = 200;
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: {
                ...sessionFixture,
                roles: ['admin'],
                companies: [company],
                permissions: [
                  'AuditTrail:View',
                  'ErrorLogs:View',
                  'ErrorLogs:Export',
                  ...(detailed ? ['ErrorLogs:ViewDetails'] : []),
                ],
              },
            };
          } else if (endpoint.endsWith('/csrf')) body = { requestToken: 'company-log-fixture' };
          else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint === '/api/v1/audit-trail/filters')
            body = {
              modules: [{ moduleCode: 'hr', entityNames: ['Department'] }],
            };
          else if (endpoint === '/api/v1/audit-trail') {
            const query = Object.fromEntries(url.searchParams);
            requests.push({ endpoint, query });
            assert.ok(!query.tenantId && !query.companyId);
            const second = !!query.cursor;
            const all = Array.from({ length: second ? 2 : 25 }, (_, index) => ({
              ...auditFixture,
              id: index + (second ? 26 : 1),
              entityKey: String(index + (second ? 26 : 1)),
              entityDisplay: 'Company record ' + (index + (second ? 26 : 1)),
            }));
            body = {
              items: query.entityKey
                ? all.filter((item) => item.entityKey === query.entityKey)
                : all,
              nextCursor: query.entityKey || second ? null : 'company-next',
            };
          } else if (endpoint.startsWith('/api/v1/audit-trail/hr/')) {
            const id = Number(endpoint.split('/').at(-1));
            body = {
              ...auditDetailFixture,
              entry: {
                ...auditFixture,
                id,
                entityKey: String(id),
                entityDisplay: 'Company record ' + id,
              },
            };
          } else if (endpoint === '/api/v1/error-logs/export') {
            requests.push({ endpoint, query: Object.fromEntries(url.searchParams) });
            await route.fulfill({
              status: 200,
              body: xlsx,
              headers: {
                'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition': 'attachment; filename=error-logs.xlsx',
              },
            });
            return;
          } else if (endpoint === '/api/v1/error-logs') {
            const query = Object.fromEntries(url.searchParams);
            requests.push({ endpoint, query });
            assert.ok(!query.tenantId && !query.companyId);
            const page = Number(query.page),
              pageSize = Number(query.pageSize);
            const rows = query.search
              ? entries.filter((row) => row.summary.includes(query.search))
              : entries;
            body = {
              items: rows.slice((page - 1) * pageSize, page * pageSize),
              totalCount: rows.length,
              page,
              pageSize,
            };
          } else if (endpoint.startsWith('/api/v1/error-logs/')) {
            assert.ok(detailed, 'Details requested without the grant');
            const id = endpoint.split('/').at(-1);
            const entry = entries.find((item) => item.id === id);
            assert.ok(entry);
            body = { entry, diagnostics: ['Company-only redacted diagnostic'] };
          } else {
            errors.push('Unexpected endpoint ' + endpoint);
            status = 404;
          }
          await route.fulfill({ status, json: body });
        } catch (error) {
          errors.push(String(error));
          await route.abort().catch(() => {});
        }
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.administration'] })
          .click();
        await page.locator('erp-launcher-tile a').filter({ hasText: t['menu.auditTrail'] }).click();
        const audit = page.getByTestId('system-audit');
        const auditRows = audit.locator('[data-collection-row]');
        await expect(auditRows).toHaveCount(25);
        await auditRows
          .first()
          .locator('td')
          .filter({ hasText: 'Company record 1' })
          .first()
          .click();
        const dialog = page.getByRole('dialog').first();
        await expect(
          dialog.getByText('<script>literal text</script>', { exact: true }).first(),
        ).toBeVisible();
        await dialog
          .getByRole('button', { name: a('close'), exact: true })
          .last()
          .click();
        const auditFooter = audit.locator('erp-collection-footer');
        for (let index = 0; index < 25; index++)
          await auditFooter
            .getByRole('button', { name: t['pagination.goToNextRecord'], exact: true })
            .click();
        await expect
          .poll(() => requests.filter((request) => request.query.cursor === 'company-next').length)
          .toBeGreaterThan(0);
        await expect(auditRows).toHaveCount(2);
        await page.getByRole('button', { name: t['navigation.filter'], exact: true }).click();
        const auditSearch = audit.getByPlaceholder(a('recordKey'), { exact: true });
        await auditSearch.fill('2');
        await expect
          .poll(() => requests.some((request) => request.query.entityKey === '2'))
          .toBe(true);
        await expect(auditRows).toHaveCount(1);
        await page.screenshot({
          path: path.join(output, language + '-' + viewport.width + '-audit.png'),
        });
        await page.goto(origin + '/advanced-tools/error-logs');
        const errorsWorkspace = page.getByTestId('system-error-logs');
        const errorRows = errorsWorkspace.locator('erp-data-table [data-collection-row]');
        await expect(errorRows).toHaveCount(25);
        await expect(
          errorsWorkspace.getByRole('columnheader', { name: e('ipAddress'), exact: true }),
        ).toHaveCount(0);
        await errorRows
          .first()
          .getByRole('button', { name: e('view'), exact: true })
          .click();
        await expect(dialog.getByText('Company error 1', { exact: true })).toBeVisible();
        await expect(
          dialog.getByText('Company-only redacted diagnostic', { exact: true }),
        ).toHaveCount(0);
        await expect(dialog.getByText(e('diagnostics'), { exact: true })).toHaveCount(0);
        await expect(dialog.getByText(e('ipAddress'), { exact: true })).toHaveCount(0);
        await dialog.getByRole('button', { name: t['actions.close'], exact: true }).last().click();
        const footer = errorsWorkspace.locator('erp-collection-footer');
        await footer
          .getByRole('button', { name: t['pagination.goToLastRecord'], exact: true })
          .click();
        await expect(errorRows).toHaveCount(2);
        await page.getByRole('button', { name: t['navigation.filter'], exact: true }).click();
        await errorsWorkspace
          .getByPlaceholder(e('search'), { exact: true })
          .fill('Company error 27');
        await expect(errorRows).toHaveCount(1);
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: e('export'), exact: true }).click();
        assert.equal((await download).suggestedFilename(), 'error-logs.xlsx');
        assert.ok(
          requests.some(
            (request) =>
              request.endpoint.endsWith('/export') && request.query.search === 'Company error 27',
          ),
        );
        await page.getByRole('button', { name: t['views.cards'], exact: true }).click();
        await expect(errorsWorkspace.locator('erp-card-list [data-collection-row]')).toHaveCount(1);
        await page.screenshot({
          path: path.join(output, language + '-' + viewport.width + '-errors.png'),
        });
        detailed = false;
        await page.reload();
        await expect(errorsWorkspace.locator('erp-card-list [data-collection-row]')).toHaveCount(
          25,
        );
        await expect(
          errorsWorkspace.getByRole('button', { name: e('view'), exact: true }),
        ).toHaveCount(0);
        await page.goto(origin + '/super-admin/error-logs');
        await expect(page).toHaveURL(/\/(home|apps)$/);
        await page.goto(origin + '/super-admin/audit-trail');
        await expect(page).toHaveURL(/\/(home|apps)$/);
        assert.deepEqual(errors, []);
        console.log(
          'PASS company audit/errors ' + language + ' ' + viewport.width + '×' + viewport.height,
        );
      } catch (error) {
        await page
          .screenshot({ path: path.join(output, language + '-' + viewport.width + '-failure.png') })
          .catch(() => {});
        throw new Error(errors.join(', '), { cause: error });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
