import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** Accounting Slice 1 Batch 1: hub -> company settings -> accounts (tree + list + onboarding), EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-accounting-slice1-batch1');
fs.mkdirSync(output, { recursive: true });
const acc = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/accounting.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];

const permissions = [
  'AccountingSettings:View',
  'AccountingSettings:Edit',
  'Books:View',
  'Currencies:View',
  'Accounts:View',
  'Accounts:Create',
  'Accounts:Edit',
  'Accounts:Archive',
  'Accounts:Restore',
];

const treePayload = [
  {
    id: 1,
    code: '1',
    nameEn: 'Assets',
    nameAr: 'الأصول',
    accountType: 1,
    allowPosting: false,
    children: [
      {
        id: 2,
        code: '11',
        nameEn: 'Current Assets',
        nameAr: 'الأصول المتداولة',
        accountType: 1,
        allowPosting: false,
        children: [
          {
            id: 3,
            code: '1101',
            nameEn: 'Main Cash',
            nameAr: 'الخزينة الرئيسية',
            accountType: 1,
            allowPosting: true,
            children: [],
          },
        ],
      },
    ],
  },
];

const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    const a = acc[language];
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
                  requiredPermissions: ['Accounts:View'],
                },
              ],
            },
          ]);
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
            metaData: { currentPage: 1, pageSize: 100, totalCount: 1, totalPages: 1 },
          });
        }
        if (p.endsWith('/books')) {
          return json([
            {
              id: 2,
              code: 'MAIN',
              nameEn: 'Primary Book',
              nameAr: 'الدفتر الرئيسي',
              isPrimary: true,
              isDeleted: false,
              rowVersion: 'rv1',
            },
          ]);
        }
        if (p.endsWith('/accounting-settings')) {
          return json({
            id: 1,
            functionalCurrencyId: 1,
            primaryBookId: 2,
            fxGainAccountId: 3,
            fxLossAccountId: null,
            unrealizedFxGainAccountId: null,
            unrealizedFxLossAccountId: null,
            retainedEarningsAccountId: null,
            roundingAccountId: null,
            strictImmutableMode: false,
            createdOn: '2026-12-19T00:00:00Z',
            updatedOn: null,
            rowVersion: 'rv1',
          });
        }
        if (p.endsWith('/accounts/tree')) return json(treePayload);
        if (p.endsWith('/accounts/lookup')) {
          return json([
            {
              id: 1,
              code: '1',
              nameEn: 'Assets',
              nameAr: 'الأصول',
              accountType: 1,
              allowPosting: false,
            },
            {
              id: 3,
              code: '1101',
              nameEn: 'Main Cash',
              nameAr: 'الخزينة الرئيسية',
              accountType: 1,
              allowPosting: true,
            },
          ]);
        }
        if (p.endsWith('/accounts/code-proposal')) return json({ code: '2' });
        if (p.endsWith('/accounts')) {
          return json({
            items: [
              {
                id: 3,
                code: '1101',
                nameEn: 'Main Cash',
                nameAr: 'الخزينة الرئيسية',
                accountType: 1,
                accountHierarchyLevelId: null,
                parentAccountId: 2,
                allowPosting: true,
                manualPostingPolicy: 1,
                currencyPolicy: 1,
                specificCurrencyId: null,
                isDeleted: false,
                createdOn: '2026-12-19T00:00:00Z',
                updatedOn: null,
                rowVersion: 'rv1',
              },
            ],
            metaData: { currentPage: 1, pageSize: 25, totalCount: 1, totalPages: 1 },
          });
        }
        return json({});
      });

      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(String(error)));

      await page.goto(`${origin}/finance/ledger-setup`, { waitUntil: 'networkidle' });
      await expect(page.getByText(a['ledgerSetup.companySettings.title']).first()).toBeVisible();
      await expect(page.getByText(a['ledgerSetup.accounts.title']).first()).toBeVisible();

      await page.goto(`${origin}/finance/ledger-setup/company-settings`, {
        waitUntil: 'networkidle',
      });
      await expect(page.locator('[data-testid="company-settings-page"]')).toBeVisible();
      const overflowSettings = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowSettings, false, `Overflow on company-settings ${language}/${width}`);

      await page.goto(`${origin}/finance/ledger-setup/accounts`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-testid="accounts-page"]')).toBeVisible();
      await expect(page.getByText(language === 'ar' ? 'الأصول' : 'Assets').first()).toBeVisible();
      const overflowAccounts = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowAccounts, false, `Overflow on accounts ${language}/${width}`);

      await page.screenshot({ path: path.join(output, `accounts-${language}-${width}.png`) });
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
