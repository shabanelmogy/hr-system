import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** HR Workforce Planning: hub -> plans -> budgets -> envelopes -> amendments -> staffing requests -> trace, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-hr-workforce');
fs.mkdirSync(output, { recursive: true });
const wf = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/hr-workforce.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'WorkforcePlans:View',
  'WorkforcePlans:Create',
  'WorkforcePlans:Edit',
  'WorkforcePlans:Archive',
  'WorkforcePlans:Restore',
  'WorkforcePlans:Approve',
  'WorkforceBudgets:View',
  'WorkforceBudgets:Create',
  'WorkforceBudgets:Edit',
  'WorkforceBudgets:Submit',
  'WorkforceBudgets:Review',
  'PositionEnvelopes:View',
  'EnvelopeAmendments:View',
  'EnvelopeAmendments:Create',
  'EnvelopeAmendments:Approve',
  'StaffingRequests:View',
  'StaffingRequests:Create',
  'StaffingRequests:Approve',
  'WorkforcePlanning:ViewTrace',
  'WorkforcePlanning:ViewFinancials',
];
const meta = (total = 1) => ({
  currentPage: 1,
  pageSize: 10,
  totalCount: total,
  totalPages: 1,
});
const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    const t = wf[language];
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
        if (p.endsWith('/csrf')) return json({ requestToken: 'wf-token' });
        if (p.endsWith('/realtime-token')) return json({}, 403);
        if (p.endsWith('/modules/accessible')) {
          return json([
            {
              code: 'hr',
              name: 'HR',
              isDefault: true,
              submodules: [
                {
                  code: 'workforce',
                  name: 'Workforce',
                  entryPath: null,
                  requiredPermissions: ['WorkforcePlans:View'],
                },
              ],
            },
          ]);
        }
        if (p.endsWith('/fiscal-years/lookup')) {
          return json([{ id: 1, code: 'FY27', nameEn: 'FY 2027', nameAr: 'سنة 2027', status: 2 }]);
        }
        if (p.endsWith('/positions/lookup') || p.endsWith('/branches/lookup')) {
          return json([{ id: 1, code: 'HQ', nameEn: 'Headquarters', nameAr: 'المقر' }]);
        }
        if (p.endsWith('/workforce-planning/plans')) {
          return json({
            items: [
              {
                id: 1,
                planSeriesId: 's-1',
                planCode: 'WP-2027',
                fiscalYearId: 1,
                revisionNumber: 1,
                titleEn: 'FY27 Plan',
                titleAr: 'خطة 2027',
                status: 1,
                linesCount: 1,
                newHireSlots: 2,
                replacementSlots: 1,
                plannedHiringSlots: 3,
                isEffective: false,
                isDeleted: false,
                createdOn: '2026-12-01T00:00:00Z',
                updatedOn: null,
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/workforce-planning/budgets/source-plans')) {
          return json({ items: [], metaData: meta(0) });
        }
        if (p.endsWith('/workforce-planning/budgets')) {
          return json({
            items: [
              {
                id: 1,
                budgetCode: 'WB-2027',
                workforcePlanId: 1,
                fiscalYearId: 1,
                revisionNumber: 1,
                currencyCode: 'EGP',
                status: 1,
                totalAuthorizedHeadcount: 3,
                totalSalaryBudget: 300000,
                totalRecruitmentBudget: 25000,
                grandTotalBudget: 325000,
                isEffective: false,
                createdOn: '2026-12-01T00:00:00Z',
                updatedOn: null,
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/workforce-planning/position-envelopes')) {
          return json({
            items: [
              {
                id: 1,
                envelopeCode: 'ENV-01',
                workforceBudgetId: 1,
                fiscalYearId: 1,
                positionId: 1,
                branchId: 1,
                departmentId: 1,
                divisionId: 1,
                currencyCode: 'EGP',
                authorizedHeadcount: 3,
                reservedHeadcount: 1,
                hiredHeadcount: 0,
                availableHeadcount: 2,
                authorizedSalaryBudget: 300000,
                reservedSalaryBudget: 100000,
                contractedSalaryBudget: 0,
                availableSalaryBudget: 200000,
                createdOn: '2026-12-01T00:00:00Z',
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/workforce-planning/envelope-amendments')) {
          return json({
            items: [
              {
                id: 1,
                envelopeId: 1,
                envelopeCode: 'ENV-01',
                additionalHeadcount: 1,
                additionalSalaryCost: 50000,
                status: 1,
                createdOn: '2026-12-02T00:00:00Z',
                updatedOn: null,
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/workforce-planning/staffing-requests')) {
          return json({
            items: [
              {
                id: 1,
                envelopeId: 1,
                envelopeCode: 'ENV-01',
                requestedHeadcount: 1,
                estimatedAnnualSalaryPerSlot: 120000,
                estimatedFiscalYearCostPerSlot: 120000,
                totalReservedCost: 120000,
                targetStartDate: '2027-01-01',
                requestType: 1,
                priority: 2,
                status: 1,
                remainingAllocatable: 1,
                remainingToHire: 1,
                createdOn: '2026-12-02T00:00:00Z',
                rowVersion: 'rv1',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/workforce-planning/trace/application/1')) {
          return json({
            nodes: [
              {
                key: 'wp-1',
                kind: 'Plan',
                title: 'WP-2027',
                status: 'Approved',
                occurredOn: null,
                fiscalCost: null,
                currencyCode: null,
              },
            ],
            edges: [],
          });
        }
        return json({}, 404);
      });

      const page = await context.newPage();
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(`${origin}/workforce-planning`, { waitUntil: 'domcontentloaded' });
      await expect(
        page.getByRole('link', { name: new RegExp(t['workforcePlanning.title']) }),
      ).toBeVisible();
      await page.getByRole('link', { name: new RegExp(t['workforcePlanning.title']) }).click();
      await expect(page.getByText('WP-2027')).toBeVisible();

      await page.goto(`${origin}/workforce-planning/budgets`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('WB-2027')).toBeVisible();

      await page.goto(`${origin}/workforce-planning/position-envelopes`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('ENV-01')).toBeVisible();

      await page.goto(`${origin}/workforce-planning/envelope-amendments`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('ENV-01')).toBeVisible();

      await page.goto(`${origin}/workforce-planning/staffing-requests`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText('ENV-01')).toBeVisible();

      await page.goto(`${origin}/workforce-planning/trace`, { waitUntil: 'domcontentloaded' });
      await expect(
        page.getByRole('heading', { name: t['workforceTrace.commitmentTitle'] }),
      ).toBeVisible();

      assert.equal(errors.length, 0, `Page errors on ${language}/${width}: ${errors.join('; ')}`);
      await page.screenshot({
        path: path.join(output, `workforce-${language}-${width}.png`),
        fullPage: false,
      });
      await context.close();
      console.log(`Workforce passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
