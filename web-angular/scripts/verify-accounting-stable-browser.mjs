import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** Accounting stable masters: hub -> fiscal years -> cost centers -> currencies, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-accounting-stable');
fs.mkdirSync(output, { recursive: true });
const acc = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/accounting.json'), 'utf8'),
);
const org = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/hr-org-structure.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'FiscalYears:View',
  'FiscalYears:Create',
  'FiscalYears:Edit',
  'FiscalYears:Archive',
  'FiscalYears:Restore',
  'FiscalYears:Open',
  'FiscalYears:BeginClosing',
  'FiscalYears:Close',
  'FiscalYears:Lock',
  'FiscalYears:Reopen',
  'FiscalYears:SetCurrent',
  'CostCenters:View',
  'CostCenters:Create',
  'CostCenters:Edit',
  'CostCenters:Archive',
  'CostCenters:Restore',
  'Currencies:View',
  'Currencies:Create',
  'Currencies:Edit',
  'Currencies:Archive',
  'Currencies:Restore',
];
const meta = (total = 1) => ({ currentPage: 1, pageSize: 10, totalCount: total, totalPages: 1 });
const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    const a = acc[language];
    const o = org[language];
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
      const errors = [];
      await context.route('**/api/**', async (route) => {
        const url = new URL(route.request().url());
        assert.equal(url.origin, api);
        const p = url.pathname;
        const json = (body, status = 200) =>
          route.fulfill({
            status,
            contentType: 'application/json',
            body: JSON.stringify(body),
          });
        if (p.endsWith('/session') || p.endsWith('/refresh')) {
          return json({
            isAuthenticated: true,
            user: { ...sessionFixture, userId: 'actor', roles: ['admin'], permissions },
          });
        }
        if (p.endsWith('/runtime')) {
          return json({ catalogVersion: version, revision: 0, overrides: [] });
        }
        if (p.endsWith('/csrf')) return json({ requestToken: 'acc-token' });
        if (p.endsWith('/realtime-token')) return json({}, 403);
        if (p.endsWith('/modules/accessible')) {
          return json([
            {
              code: 'acc',
              name: 'Accounting',
              isDefault: false,
              submodules: [
                {
                  code: 'ledger-setup',
                  name: 'Ledger Setup',
                  entryPath: null,
                  requiredPermissions: ['FiscalYears:View'],
                },
              ],
            },
          ]);
        }
        if (p.endsWith('/fiscal-years')) {
          return json({
            items: [
              {
                id: 1,
                code: 'FY-2027',
                nameEn: 'Fiscal Year 2027',
                nameAr: 'السنة المالية 2027',
                startDate: '2027-01-01',
                endDate: '2027-12-31',
                periodFrequency: 1,
                status: 2,
                isCurrent: true,
                periodsCount: 12,
                isDeleted: false,
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/cost-centers/lookup')) {
          return json([{ id: 1, code: 'CC-100', nameEn: 'Operations', nameAr: 'العمليات' }]);
        }
        if (p.endsWith('/cost-centers')) {
          return json({
            items: [
              {
                id: 1,
                code: 'CC-100',
                nameEn: 'Operations',
                nameAr: 'العمليات',
                isDeleted: false,
                descriptionEn: null,
                descriptionAr: null,
                parentCostCenterId: null,
                parentNameEn: null,
                parentNameAr: null,
                managerId: null,
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/currencies')) {
          return json({
            items: [
              {
                id: 1,
                currencyCode: 'EGP',
                nameEn: 'Egyptian Pound',
                nameAr: 'الجنيه المصري',
                symbol: 'ج.م',
                isDeleted: false,
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        return json({}, 404);
      });

      const page = await context.newPage();
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(`${origin}/finance/ledger-setup`, { waitUntil: 'domcontentloaded' });
      await expect(
        page.getByRole('link', { name: new RegExp(a['fiscalYears.title']) }),
      ).toBeVisible();
      await expect(
        page.getByRole('link', {
          name: new RegExp(o['organizationalStructure.resources.cost-centers']),
        }),
      ).toBeVisible();
      await expect(
        page.getByRole('link', { name: new RegExp(a['currencies.title']) }),
      ).toBeVisible();

      await page.getByRole('link', { name: new RegExp(a['fiscalYears.title']) }).click();
      await expect(page.getByText('FY-2027')).toBeVisible();

      await page.goto(`${origin}/finance/ledger-setup/cost-centers`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('CC-100')).toBeVisible();

      await page.goto(`${origin}/finance/ledger-setup/currencies`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('EGP')).toBeVisible();

      assert.equal(errors.length, 0, `Page errors on ${language}/${width}: ${errors.join('; ')}`);
      await page.screenshot({
        path: path.join(output, `accounting-${language}-${width}.png`),
        fullPage: false,
      });
      await context.close();
      console.log(`Accounting stable passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
