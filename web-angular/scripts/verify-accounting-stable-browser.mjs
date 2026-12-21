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
        if (/\/fiscal-years\/\d+$/.test(p)) {
          return json({
            id: 1,
            code: 'FY-2027',
            nameEn: 'Fiscal Year 2027',
            nameAr: 'السنة المالية 2027',
            startDate: '2027-01-01',
            endDate: '2027-12-31',
            periodFrequency: 1,
            status: 2,
            isCurrent: true,
            isDeleted: false,
            rowVersion: 'rv1',
            periods: [
              {
                id: 101,
                sequence: 1,
                code: 'FY-2027-P01',
                nameEn: 'Period 1',
                nameAr: 'الفترة 1',
                startDate: '2027-01-01',
                endDate: '2027-01-31',
                status: 2,
              },
            ],
          });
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
                descriptionEn: 'Primary operations cost center',
                descriptionAr: 'مركز تكلفة العمليات الرئيسي',
                parentCostCenterId: null,
                parentNameEn: null,
                parentNameAr: null,
                managerId: null,
              },
              {
                id: 2,
                code: 'CC-101',
                nameEn: 'Logistics',
                nameAr: 'اللوجستيات',
                isDeleted: false,
                descriptionEn: 'Fleet and warehousing',
                descriptionAr: 'الأسطول والمستودعات',
                parentCostCenterId: 1,
                parentNameEn: 'Operations',
                parentNameAr: 'العمليات',
                managerId: null,
              },
            ],
            metaData: meta(2),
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
      await expect(page.getByText('FY-2027').first()).toBeVisible();
      const fyText = await page.locator('[data-testid="fiscal-years"]').innerText();
      assert.equal(fyText.includes('fields.nameEn'), false, 'Raw fields.nameEn key leaked');
      const overflowFy = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowFy, false, `Overflow on fiscal-years ${language}/${width}`);
      await page.screenshot({
        path: path.join(output, `fiscal-years-${language}-${width}.png`),
        fullPage: false,
      });
      const core = JSON.parse(
        fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
      )[language];
      await page.getByRole('button', { name: core['views.cards'], exact: true }).click();
      const fiscalCards = page.locator('erp-card-list');
      await expect(fiscalCards).toContainText('Fiscal Year 2027');
      await expect(fiscalCards).toContainText('السنة المالية 2027');
      await expect(fiscalCards).toContainText(a['fiscalYears.frequency.monthly']);
      await page.getByRole('button', { name: core['views.grid'], exact: true }).click();
      await page.getByRole('button', { name: a['fiscalYears.actions.add'] }).click();
      const fyDialog = page.getByRole('dialog', { name: a['fiscalYears.form.addTitle'] });
      await expect(fyDialog).toBeVisible();
      const fySteps = fyDialog.locator('erp-step-form [role="tab"]');
      await expect(fySteps).toHaveCount(3);
      const inspectDialogLayout = (stepName) =>
        page.evaluate((step) => {
          const dlg = document.querySelector('[role="dialog"]');
          const content = dlg?.querySelector('.p-dialog-content');
          const footer = dlg?.querySelector('.p-dialog-footer');
          const grid = dlg?.querySelector('.periods-grid');
          return {
            step,
            dialogOverflowX: dlg ? dlg.scrollWidth > dlg.clientWidth + 1 : true,
            contentOverflowX: content ? content.scrollWidth > content.clientWidth + 1 : true,
            contentOverflowY: content ? content.scrollHeight > content.clientHeight + 1 : true,
            gridOverflowY: grid ? grid.scrollHeight > grid.clientHeight + 1 : false,
            footerTop: footer ? footer.getBoundingClientRect().top : null,
          };
        }, stepName);

      const fyStep1Layout = await inspectDialogLayout('step1');
      assert.equal(
        fyStep1Layout.dialogOverflowX,
        false,
        `Dialog overflow step1 ${language}/${width}`,
      );
      assert.equal(
        fyStep1Layout.contentOverflowX,
        false,
        `Content overflow step1 ${language}/${width}`,
      );
      if (width === 1440) {
        assert.equal(
          fyStep1Layout.contentOverflowY,
          false,
          `Vertical scroll step1 ${language}/${width}`,
        );
      }
      await page.screenshot({
        path: path.join(output, `fiscal-year-dialog-step1-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });

      const codeField = fyDialog.locator('erp-text-field input').first();
      await codeField.fill('!');
      await fyDialog.getByRole('button', { name: core['actions.next'] }).click();
      await expect(codeField).toBeFocused();
      await expect(fyDialog.getByText(a['fiscalYears.validation.code'])).toBeVisible();
      await expect(fyDialog.locator('erp-text-field input[aria-invalid="true"]')).toHaveCount(3);
      await codeField.fill('FY-2028');
      await fyDialog.locator('erp-text-field input').nth(1).fill('Fiscal Year 2028');
      await fyDialog.locator('erp-text-field input').nth(2).fill('السنة المالية 2028');
      await fyDialog.getByRole('button', { name: core['actions.next'] }).click();
      await expect(fyDialog.locator('p-step').nth(1)).toHaveAttribute('aria-current', 'step');
      const fyStep2Layout = await inspectDialogLayout('step2');
      assert.equal(
        fyStep2Layout.dialogOverflowX,
        false,
        `Dialog overflow step2 ${language}/${width}`,
      );
      assert.equal(
        fyStep2Layout.contentOverflowX,
        false,
        `Content overflow step2 ${language}/${width}`,
      );
      if (width === 1440) {
        assert.equal(
          fyStep2Layout.contentOverflowY,
          false,
          `Vertical scroll step2 ${language}/${width}`,
        );
        assert.ok(
          fyStep1Layout.footerTop !== null &&
            fyStep2Layout.footerTop !== null &&
            Math.abs(fyStep2Layout.footerTop - fyStep1Layout.footerTop) <= 2,
          `Footer jumped step1->step2 ${language}/${width}: ${fyStep1Layout.footerTop} -> ${fyStep2Layout.footerTop}`,
        );
      }
      await page.screenshot({
        path: path.join(output, `fiscal-year-dialog-step2-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });

      const startInput = fyDialog.locator('erp-date-field input').first();
      await startInput.fill('2028-01-01');
      await startInput.blur();
      await fyDialog.getByRole('button', { name: core['actions.next'] }).click();
      await expect(fyDialog.locator('p-step').nth(2)).toHaveAttribute('aria-current', 'step');
      await expect(fyDialog.locator('.period-card')).toHaveCount(12);
      await page.evaluate(() => document.fonts.ready);
      const periodText = fyDialog.locator('.period-name, .period-dates');
      await expect(periodText).toHaveCount(24);
      const clippedPeriods = await periodText.evaluateAll((fields) =>
        fields
          .filter((field) => {
            const card = field.closest('.period-card').getBoundingClientRect();
            const rect = field.getBoundingClientRect();
            return (
              !field.textContent.trim() ||
              !rect.width ||
              !rect.height ||
              field.scrollWidth > field.clientWidth + 1 ||
              field.scrollHeight > field.clientHeight + 1 ||
              rect.left < card.left ||
              rect.right > card.right
            );
          })
          .map((field) => field.textContent.trim()),
      );
      assert.deepEqual(clippedPeriods, [], `Clipped period text ${language}/${width}`);
      await expect(fyDialog.getByText('FY-2028-P01')).toBeVisible();
      await expect(fyDialog.getByText('FY-2028-P12')).toBeVisible();
      const fyStep3Layout = await inspectDialogLayout('step3');
      assert.equal(
        fyStep3Layout.dialogOverflowX,
        false,
        `Dialog overflow step3 ${language}/${width}`,
      );
      assert.equal(
        fyStep3Layout.contentOverflowX,
        false,
        `Content overflow step3 ${language}/${width}`,
      );
      if (width === 1440) {
        assert.equal(
          fyStep3Layout.contentOverflowY,
          false,
          `Vertical scroll step3 ${language}/${width}`,
        );
        assert.equal(
          fyStep3Layout.gridOverflowY,
          false,
          `Periods grid vertical scroll step3 ${language}/${width}`,
        );
        assert.ok(
          fyStep1Layout.footerTop !== null &&
            fyStep3Layout.footerTop !== null &&
            Math.abs(fyStep3Layout.footerTop - fyStep1Layout.footerTop) <= 2,
          `Footer jumped step1->step3 ${language}/${width}: ${fyStep1Layout.footerTop} -> ${fyStep3Layout.footerTop}`,
        );
      }
      await page.screenshot({
        path: path.join(output, `fiscal-year-dialog-step3-${language}-${width}.png`),
        fullPage: false,
        animations: 'disabled',
      });
      const lastPeriod = fyDialog.locator('.period-card').last();
      await lastPeriod.scrollIntoViewIfNeeded();
      await expect(lastPeriod).toBeInViewport({ ratio: 0.99 });
      await fyDialog.locator('button').first().click();
      const unsaved = page
        .getByRole('dialog')
        .filter({ hasText: core['messages.unsavedChangesConfirm'] });
      await expect(unsaved).toBeVisible();
      await unsaved.locator('[dialogActions] button').first().click();
      await expect(unsaved).toBeHidden();
      await expect(fyDialog.getByText('FY-2028-P12')).toBeVisible();
      await fyDialog.getByRole('button', { name: core['actions.cancel'], exact: true }).click();
      await unsaved.getByRole('button', { name: core['messages.discardChanges'] }).click();
      await expect(unsaved).toBeHidden();
      await expect(fyDialog).toBeHidden();

      await page.goto(`${origin}/finance/ledger-setup/cost-centers`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('CC-100')).toBeVisible();
      await expect(page.getByText('CC-101')).toBeVisible();
      await page.locator('[data-tree-node-id="1"]').click();
      await expect(page.locator('[data-testid="cost-center-detail-panel"]')).toBeVisible();
      await expect(page.locator('[data-testid="cost-center-detail-panel"]')).toContainText(
        'CC-100',
      );
      const overflowCostCenters = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflowCostCenters, false, `Overflow on cost-centers ${language}/${width}`);
      await page.screenshot({
        path: path.join(output, `cost-centers-${language}-${width}.png`),
        fullPage: false,
      });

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
