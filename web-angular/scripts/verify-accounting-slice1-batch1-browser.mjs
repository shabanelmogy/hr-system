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
    code: '5',
    nameEn: 'Expenses',
    nameAr: 'المصروفات',
    accountType: 5,
    allowPosting: false,
    children: [
      {
        id: 2,
        code: '52',
        nameEn: 'Operating & Admin Expenses',
        nameAr: 'المصروفات التشغيلية والإدارية',
        accountType: 5,
        allowPosting: false,
        children: [
          {
            id: 3,
            code: '5201',
            nameEn: 'Salaries and Wages',
            nameAr: 'الرواتب والأجور',
            accountType: 5,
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
        if (p.endsWith('/accounting-books')) {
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
              code: '5',
              nameEn: 'Expenses',
              nameAr: 'المصروفات',
              accountType: 5,
              allowPosting: false,
            },
            {
              id: 2,
              code: '52',
              nameEn: 'Operating & Admin Expenses',
              nameAr: 'المصروفات التشغيلية والإدارية',
              accountType: 5,
              allowPosting: false,
            },
            {
              id: 3,
              code: '5201',
              nameEn: 'Salaries and Wages',
              nameAr: 'الرواتب والأجور',
              accountType: 5,
              allowPosting: true,
            },
          ]);
        }
        if (/\/accounts\/\d+$/.test(p)) {
          return json({
            id: 3,
            code: '5201',
            nameEn: 'Salaries and Wages',
            nameAr: 'الرواتب والأجور',
            accountType: 5,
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
          });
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

      await page.goto(`${origin}/apps/acc`, { waitUntil: 'networkidle' });
      await expect(page.locator('erp-workspace-hub')).toBeVisible();
      await expect(page.locator('.launcher-tile')).toHaveCount(0);
      await expect(page.locator('erp-workspace-hub .hub-card').first()).toBeVisible();
      if (language === 'en' && width === 1440) {
        await page.screenshot({ path: path.join(output, 'accounting-module-en-1440.png') });
      }
      const overflowAccModule = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowAccModule, false, `Overflow on /apps/acc ${language}/${width}`);

      await page.goto(`${origin}/finance/ledger-setup`, { waitUntil: 'networkidle' });
      await expect(page.locator('erp-workspace-hub')).toBeVisible();
      await expect(page.locator('.launcher-tile')).toHaveCount(0);
      await expect(page.locator('erp-workspace-hub .hub-section')).toHaveCount(2);
      await expect(page.getByText(a['ledgerSetup.companySettings.title']).first()).toBeVisible();
      await expect(page.getByText(a['ledgerSetup.accounts.title']).first()).toBeVisible();
      if (width === 1440 || (language === 'en' && width === 390)) {
        await page.screenshot({
          path: path.join(output, `ledger-setup-hub-${language}-${width}.png`),
        });
      }
      const overflowHub = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowHub, false, `Overflow on ledger-setup hub ${language}/${width}`);

      await page.goto(`${origin}/finance/ledger-setup/company-settings`, {
        waitUntil: 'networkidle',
      });
      await expect(page.locator('[data-testid="company-settings-page"]')).toBeVisible();
      await expect(
        page.locator('[data-testid="company-settings-page"] erp-feedback-state'),
      ).toHaveCount(0);
      const saveBtn = page.locator(
        '[data-testid="company-settings-page"] erp-form footer button[type="submit"]',
      );
      await expect(saveBtn).toBeVisible();
      if (width === 1440) {
        const viewportMetrics = await page.evaluate(() => {
          const btn = document.querySelector(
            '[data-testid="company-settings-page"] erp-form footer button[type="submit"]',
          );
          const rect = btn ? btn.getBoundingClientRect() : null;
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            scrollHeight: document.documentElement.scrollHeight,
            innerHeight: window.innerHeight,
            saveBottom: rect ? rect.bottom : null,
            saveTop: rect ? rect.top : null,
          };
        });
        assert.equal(
          viewportMetrics.scrollHeight <= viewportMetrics.innerHeight + 1,
          true,
          `Outer vertical overflow on company-settings ${language}/${width}: ${JSON.stringify(viewportMetrics)}`,
        );
        assert.equal(
          viewportMetrics.saveBottom !== null &&
            viewportMetrics.saveTop !== null &&
            viewportMetrics.saveTop >= 0 &&
            viewportMetrics.saveBottom <= viewportMetrics.innerHeight + 1,
          true,
          `Save button outside initial viewport on company-settings ${language}/${width}: ${JSON.stringify(viewportMetrics)}`,
        );
      }
      if (language === 'en' && width === 1440) {
        const headingTransforms = await page.evaluate(() => {
          const check = (selector) => {
            const el = document.querySelector(selector);
            return el ? getComputedStyle(el).textTransform : null;
          };
          return {
            nav: check('erp-navigation-list nav button'),
            h1: check('[data-testid="company-settings-page"] erp-page-header h1'),
            h2: check('[data-testid="company-settings-page"] erp-surface-card h2'),
            h3: check('[data-testid="company-settings-page"] section h3'),
            tab: check('[data-testid="company-settings-page"] erp-content-tabs [role="tab"]'),
          };
        });
        for (const [key, value] of Object.entries(headingTransforms)) {
          assert.equal(
            value,
            'capitalize',
            `Expected ${key} to use text-transform: capitalize, got ${value}`,
          );
        }
      }
      const settingsTabs = page.locator(
        '[data-testid="company-settings-page"] erp-content-tabs [role="tab"]',
      );
      await expect(settingsTabs).toHaveCount(3);
      if (width === 1440 || (language === 'en' && width === 390)) {
        await page.screenshot({
          path: path.join(output, `company-settings-${language}-${width}.png`),
        });
      }
      await settingsTabs.nth(1).click();
      await expect(page.locator('[data-testid="company-settings-page"] .scope-note')).toBeVisible();
      if (width === 1440) {
        await page.screenshot({
          path: path.join(output, `company-settings-accounts-${language}-${width}.png`),
        });
      }
      await settingsTabs.nth(2).click();
      await expect(
        page.locator('[data-testid="company-settings-page"] .governance-card'),
      ).toBeVisible();
      const overflowSettings = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowSettings, false, `Overflow on company-settings ${language}/${width}`);

      await page.goto(`${origin}/finance/ledger-setup/accounts`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-testid="accounts-page"]')).toBeVisible();
      await expect(
        page.getByText(language === 'ar' ? 'المصروفات' : 'Expenses').first(),
      ).toBeVisible();
      await page.locator('[data-tree-node-id="3"]').click();
      await expect(page.locator('[data-testid="account-detail-panel"]')).toBeVisible();
      await expect(page.locator('[data-testid="account-detail-panel"]')).toContainText('5201');
      const panelOverflow = await page.evaluate(() => {
        const panel = document.querySelector('[data-testid="account-detail-panel"]');
        return panel ? panel.scrollWidth > panel.clientWidth + 1 : true;
      });
      assert.equal(panelOverflow, false, `Detail panel clipped on accounts ${language}/${width}`);
      const overflowAccounts = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowAccounts, false, `Overflow on accounts ${language}/${width}`);

      await page.screenshot({ path: path.join(output, `accounts-${language}-${width}.png`) });

      const editBtn = page
        .locator('[data-testid="account-detail-panel"] .action-bar button')
        .first();
      await editBtn.click();
      const dialog = page.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();
      const dialogOverflow = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const content = dlg?.querySelector('.p-dialog-content');
        return {
          dialog: dlg ? dlg.scrollWidth > dlg.clientWidth + 1 : true,
          content: content ? content.scrollWidth > content.clientWidth + 1 : true,
        };
      });
      assert.equal(
        dialogOverflow.dialog,
        false,
        `Dialog horizontal overflow on accounts edit ${language}/${width}`,
      );
      assert.equal(
        dialogOverflow.content,
        false,
        `Dialog content horizontal overflow on accounts edit ${language}/${width}`,
      );
      await page.screenshot({
        path: path.join(output, `account-edit-dialog-${language}-${width}.png`),
      });
      await dialog.locator('button').first().click();
      await expect(dialog).toBeHidden();

      await page.locator('.tree-toolbar-actions button').first().click();
      await expect(dialog).toBeVisible();
      const onboardingOverflow = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const content = dlg?.querySelector('.p-dialog-content');
        return {
          dialog: dlg ? dlg.scrollWidth > dlg.clientWidth + 1 : true,
          content: content ? content.scrollWidth > content.clientWidth + 1 : true,
        };
      });
      assert.equal(
        onboardingOverflow.dialog,
        false,
        `Onboarding dialog horizontal overflow ${language}/${width}`,
      );
      assert.equal(
        onboardingOverflow.content,
        false,
        `Onboarding dialog content horizontal overflow ${language}/${width}`,
      );
      await dialog.locator('button').first().click();
      await expect(dialog).toBeHidden();

      assert.deepEqual(errors, []);
      await context.close();
      console.log(`PASS ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
