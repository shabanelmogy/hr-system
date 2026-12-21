import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** Account Determination, including the shared record footer and nested scroll boundaries. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-account-determination');
fs.mkdirSync(output, { recursive: true });
const acc = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/accounting.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];

const permissions = [
  'FiscalYears:View',
  'Books:View',
  'Accounts:View',
  'AccountMappings:View',
  'AccountMappings:Create',
  'AccountMappings:Edit',
  'PostingProfiles:View',
  'PostingProfiles:Create',
  'PostingProfiles:Edit',
  'PostingProfiles:Resolve',
];

const books = [
  {
    id: 1,
    code: 'MAIN',
    nameEn: 'Primary Book',
    nameAr: 'الدفتر الرئيسي',
    isPrimary: true,
    isDeleted: false,
    rowVersion: 'rv-b1',
  },
];

const accounts = [
  {
    id: 101,
    code: '110101',
    nameEn: 'Main Cash',
    nameAr: 'الخزينة الرئيسية',
    accountType: 1,
    allowPosting: true,
  },
  {
    id: 102,
    code: '110102',
    nameEn: 'Bank Current Account',
    nameAr: 'الحساب البنكي الجاري',
    accountType: 1,
    allowPosting: true,
  },
  {
    id: 103,
    code: '1102',
    nameEn: 'Accounts Receivable',
    nameAr: 'العملاء وأوراق القبض',
    accountType: 1,
    allowPosting: true,
  },
];

const mappings = [
  {
    id: 1,
    bookId: 1,
    purposeCode: 'CASH',
    sourceType: 1,
    sourceReferenceId: null,
    accountId: 101,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    rowVersion: 'rv-m1',
  },
  {
    id: 2,
    bookId: 1,
    purposeCode: 'BANK',
    sourceType: 1,
    sourceReferenceId: null,
    accountId: 102,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    rowVersion: 'rv-m2',
  },
  {
    id: 3,
    bookId: 1,
    purposeCode: 'AR',
    sourceType: 1,
    sourceReferenceId: null,
    accountId: 103,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    rowVersion: 'rv-m3',
  },
];

const profiles = [
  {
    id: 10,
    bookId: 1,
    code: 'PP-CASH-2026',
    nameEn: 'Cash Priority Override',
    nameAr: 'تجاوز أولوية النقدية',
    purposeCode: 'CASH',
    contextType: 1,
    contextReferenceId: null,
    accountId: 102,
    priority: 10,
    version: 1,
    effectiveFrom: '2026-01-01',
    effectiveTo: null,
    rowVersion: 'rv-p1',
  },
];

// Include two complete pages and a partial final page on each tab.
for (let id = 4; id <= 23; id++) {
  mappings.push({ ...mappings[0], id, purposeCode: 'TEST_' + id });
}
for (let id = 11; id <= 32; id++) {
  profiles.push({ ...profiles[0], id, code: 'PROFILE-' + id });
}

async function checkFooter(grid) {
  const footer = grid.locator('erp-collection-footer');
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toBeInViewport({ ratio: 1 });
  await expect(footer.locator('.record-controls')).toHaveCount(1);
  await expect(footer.locator('p-paginator, erp-action-menu-button')).toHaveCount(0);
  const controls = footer.locator(
    '.record-controls button, .record-count, .page-count, erp-option-select',
  );
  await expect(controls).toHaveCount(7);
  const issues = await controls.evaluateAll((nodes) => {
    const problems = [];
    const boxes = nodes.map((node) => node.getBoundingClientRect());
    for (const [i, node] of nodes.entries()) {
      const box = boxes[i];
      if (!box.width || !box.height || node.scrollWidth > node.clientWidth + 1) {
        problems.push('clipped control ' + i);
      }
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        const bounds = parent.getBoundingClientRect();
        const css = getComputedStyle(parent);
        if (
          (css.overflowY !== 'visible' &&
            (box.top < bounds.top - 1 || box.bottom > bounds.bottom + 1)) ||
          (css.overflowX !== 'visible' &&
            (box.left < bounds.left - 1 || box.right > bounds.right + 1))
        ) {
          problems.push('control ' + i + ' clipped by ' + parent.className);
        }
      }
      for (const other of boxes.slice(i + 1)) {
        if (
          Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
        ) {
          problems.push('overlap at control ' + i);
        }
      }
    }
    return problems;
  });
  assert.deepEqual(issues, []);
}

async function exerciseGrid(page, language) {
  const grid = page.locator('erp-data-table:visible');
  const rows = grid.locator('tr[data-collection-row]');
  const viewport = grid.locator('.p-datatable-table-container');
  const footer = grid.locator('erp-collection-footer');
  const buttons = footer.locator('.record-controls button');
  const count = footer.locator('.record-count');
  const number = new Intl.NumberFormat(language);
  const at = (index) => expect(count).toHaveText(number.format(index) + ' / ' + number.format(23));
  await expect(rows).toHaveCount(10);
  await at(1);
  await checkFooter(grid);
  await expect(buttons).toHaveCount(4);
  for (const button of await buttons.all()) await expect(button).toHaveAccessibleName(/.+/);
  await expect(buttons.nth(0)).toBeDisabled();
  await expect(buttons.nth(1)).toBeDisabled();
  const size = footer.getByRole('combobox');
  await size.click();
  const list = page.getByRole('listbox');
  await expect(list.getByRole('option')).toHaveCount(4);
  await list.getByRole('option').nth(2).click();
  await expect(rows).toHaveCount(23);
  await expect(footer.locator('.page-count')).toContainText(number.format(1));
  await viewport.scrollIntoViewIfNeeded();
  const scroll = await viewport.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
    return element.scrollTop;
  });
  assert.ok(scroll > 0, 'long data must scroll inside the grid');
  const cell = rows.last().locator('td').first();
  await expect(cell).toBeInViewport();
  await cell.click({
    position: { x: language === 'ar' ? (await cell.boundingBox()).width - 15 : 15, y: 20 },
  });
  await at(23);
  await checkFooter(grid);
  await size.click();
  await list.getByRole('option').nth(1).click();
  await expect(rows).toHaveCount(10);
  await expect(footer.locator('.page-count')).toContainText(number.format(3));
  await rows.first().press('End');
  await at(10);
  await buttons.nth(2).click();
  await at(11);
  await expect(rows.first()).toBeFocused();
  await rows.first().press('ArrowUp');
  await at(10);
  await expect(rows.last()).toBeFocused();
  await buttons.last().click();
  await at(23);
  await expect(rows).toHaveCount(3);
  await expect(buttons.nth(2)).toBeDisabled();
  await expect(buttons.last()).toBeDisabled();
  await checkFooter(grid);
  await buttons.first().press('Enter');
  await at(1);
  await expect(rows.first()).toBeFocused();
  await checkFooter(grid);
  // Short landscape uses the shared shell's vertical scroll to reveal each region.
  await viewport.evaluate((body) => {
    body.scrollTop = 0;
    body.scrollIntoView({ block: 'start' });
  });
  await expect(viewport.locator('thead tr').first().locator('th').first()).toBeInViewport({
    ratio: 1,
  });
  await expect(rows.first().locator('td').first()).toBeInViewport({ ratio: 1 });
}

const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    const a = acc[language];
    for (const [width, height, mode] of [
      [390, 740, 'light'],
      [1440, 740, 'light'],
      [800, 740, 'dark'],
      [844, 390, 'dark'],
      [1152, 592, 'dark'],
    ]) {
      const context = await browser.newContext({
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
        viewport: { width, height },
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({ i18next: language, currentMode: mode, themePalette: 'green' }).map(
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
        if (p.endsWith('/csrf')) return json({ requestToken: 'ad-token' });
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
                  requiredPermissions: ['AccountMappings:View'],
                },
              ],
            },
          ]);
        }
        if (p.endsWith('/fiscal-years/context')) {
          const fy = {
            id: 1,
            code: 'FY-2027',
            nameEn: 'Fiscal Year 2027',
            nameAr: 'السنة المالية 2027',
            startDate: '2027-01-01',
            endDate: '2027-12-31',
            status: 2,
            isCurrent: true,
          };
          return json({
            selectedFiscalYear: fy,
            companyCurrentFiscalYear: fy,
            hasUserOverride: false,
            availableFiscalYears: [fy],
          });
        }
        if (p.endsWith('/accounting-books')) return json(books);
        if (p.endsWith('/accounts/lookup')) return json(accounts);
        if (p.endsWith('/account-mappings')) return json(mappings);
        if (p.endsWith('/posting-profiles/resolve-preview')) {
          return json({
            status: 1,
            accountId: 102,
            candidates: [
              {
                ruleId: 10,
                ruleType: 'PostingProfile',
                accountId: 102,
                specificity: 1,
                priority: 10,
              },
              {
                ruleId: 1,
                ruleType: 'AccountMapping',
                accountId: 101,
                specificity: 1,
                priority: 0,
              },
            ],
          });
        }
        if (p.endsWith('/posting-profiles')) return json(profiles);
        return json({}, 404);
      });

      const page = await context.newPage();
      page.on('pageerror', (err) => errors.push(err.message));

      await page.goto(`${origin}/finance/ledger-setup`, { waitUntil: 'domcontentloaded' });
      const hubLink = page.getByRole('link', {
        name: new RegExp(a['ledgerSetup.accountDetermination.title']),
      });
      await expect(hubLink).toBeVisible();
      await hubLink.click();

      const pageRoot = page.locator('[data-testid="account-determination-page"]');
      await expect(pageRoot).toBeVisible();
      await expect(pageRoot.getByText('CASH', { exact: true }).first()).toBeVisible();
      await expect(pageRoot.locator('erp-page-header .refresh button')).toBeVisible();
      const filterBtn = pageRoot.locator('erp-page-header .filter button');
      await expect(filterBtn).toBeVisible();
      await exerciseGrid(page, language);
      if (width === 1440) {
        await page.locator('.drawer-toggle button').click();
        await expect
          .poll(async () => (await page.locator('.workspace-sidebar').boundingBox()).width)
          .toBe(280);
        await checkFooter(pageRoot.locator('erp-data-table:visible'));
        await page.locator('.drawer-toggle button').click();
        await expect
          .poll(async () => (await page.locator('.workspace-sidebar').boundingBox()).width)
          .toBe(64);
      }
      if (width === 1440 || width === 390 || width === 844) {
        await filterBtn.click();
        await expect(filterBtn).toHaveAttribute('aria-expanded', 'true');
        await expect(
          pageRoot.locator('erp-data-table:visible [toolbarFilters] erp-option-select').first(),
        ).toBeVisible();
        const overflowFilters = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        assert.equal(overflowFilters, false, `Overflow filters ${language}/${width}`);
        await checkFooter(pageRoot.locator('erp-data-table:visible'));
        await filterBtn.click();
        await expect(filterBtn).toHaveAttribute('aria-expanded', 'false');
      }
      const overflowMappings = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowMappings, false, `Overflow mappings ${language}/${width}`);
      await page.screenshot({
        path: path.join(output, `account-determination-mappings-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });

      // Open Add Account Mapping dialog & verify zero overflow
      await page
        .getByRole('button', {
          name: language === 'ar' ? 'إضافة ربط حساب' : 'Add Account Mapping',
        })
        .click();
      const mappingDialog = page.locator('[role="dialog"]');
      await expect(mappingDialog).toBeVisible();
      const mappingDlgOverflow = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const content = dlg?.querySelector('.p-dialog-content');
        return (
          (dlg ? dlg.scrollWidth > dlg.clientWidth + 1 : true) ||
          (content ? content.scrollWidth > content.clientWidth + 1 : true)
        );
      });
      assert.equal(mappingDlgOverflow, false, `Mapping dialog overflow ${language}/${width}`);
      await mappingDialog.locator('button').first().click();
      await expect(mappingDialog).toBeHidden();

      // Switch to Tab 2: Posting Profiles
      const tabs = pageRoot.locator('[role="tab"]');
      await expect(tabs).toHaveCount(2);
      await tabs.nth(1).click();
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
      await expect(pageRoot.getByText('PP-CASH-2026', { exact: true }).first()).toBeVisible();
      await exerciseGrid(page, language);
      await page.screenshot({
        path: path.join(output, `account-determination-profiles-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });

      // Open Resolution Preview dialog & execute read-only preview
      await page
        .getByRole('button', {
          name: language === 'ar' ? 'معاينة تحديد الحساب' : 'Resolution Preview',
        })
        .click();
      const previewDialog = page.locator('[role="dialog"]');
      await expect(previewDialog).toBeVisible();
      await previewDialog
        .getByRole('button', { name: language === 'ar' ? 'تشغيل المعاينة' : 'Run Preview' })
        .click();
      await expect(previewDialog.locator('[data-testid="preview-result"]')).toBeVisible();
      await expect(previewDialog.locator('[data-testid="preview-result"]')).toContainText('110102');
      const previewDlgOverflow = await page.evaluate(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const content = dlg?.querySelector('.p-dialog-content');
        return (
          (dlg ? dlg.scrollWidth > dlg.clientWidth + 1 : true) ||
          (content ? content.scrollWidth > content.clientWidth + 1 : true)
        );
      });
      assert.equal(previewDlgOverflow, false, `Preview dialog overflow ${language}/${width}`);
      await page.screenshot({
        path: path.join(output, `account-determination-preview-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });
      await previewDialog.locator('button').first().click();
      await expect(previewDialog).toBeHidden();

      assert.equal(errors.length, 0, `Page errors on ${language}/${width}: ${errors.join('; ')}`);
      await context.close();
      console.log(`Account Determination passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
