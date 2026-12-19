import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

/** HR Recruitment: KPIs + openings/applications + requisitions + offers + settings, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-hr-recruitment');
fs.mkdirSync(output, { recursive: true });
const rec = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/hr-recruitment.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'Recruitment:View',
  'JobRequisitions:Create',
  'JobRequisitions:Submit',
  'JobRequisitions:Review',
  'JobOpenings:Create',
  'JobOpenings:Open',
  'JobOpenings:Pause',
  'JobOpenings:Close',
  'Candidates:Create',
  'EmploymentApplications:Create',
  'EmploymentApplications:Reject',
  'EmploymentApplications:Hire',
  'JobOffers:Create',
  'JobOffers:Submit',
  'JobOffers:Review',
  'JobOffers:Issue',
  'RecruitmentSettings:Edit',
];
const meta = (total = 1) => ({ currentPage: 1, pageSize: 50, totalCount: total, totalPages: 1 });
const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    const t = rec[language];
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
        if (p.endsWith('/csrf')) return json({ requestToken: 'rec-token' });
        if (p.endsWith('/realtime-token')) return json({}, 403);
        if (p.endsWith('/modules/accessible')) {
          return json([
            {
              code: 'hr',
              name: 'HR',
              isDefault: true,
              submodules: [
                {
                  code: 'recruitment',
                  name: 'Recruitment',
                  entryPath: null,
                  requiredPermissions: ['Recruitment:View'],
                },
              ],
            },
          ]);
        }
        if (p.endsWith('/dashboard/summary')) {
          return json({
            activeOpeningsCount: 2,
            activeApplicationsCount: 5,
            scheduledInterviewsCount: 1,
            pendingOffersCount: 1,
            hiredThisMonthCount: 1,
          });
        }
        if (p.endsWith('/recruitment/openings')) {
          return json({
            items: [
              {
                id: 1,
                openingNumber: 'OPEN-101',
                jobRequisitionId: 1,
                positionId: 1,
                positionTitleEn: 'Backend Engineer',
                positionTitleAr: 'مهندس خلفي',
                branchId: 1,
                branchNameEn: 'Cairo',
                branchNameAr: 'القاهرة',
                departmentId: 1,
                departmentNameEn: 'IT',
                departmentNameAr: 'تقنية',
                positionCount: 2,
                hiredCount: 0,
                availablePositions: 2,
                activeApplicationsCount: 1,
                status: 2,
                createdOn: '2026-12-01T00:00:00Z',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/recruitment/applications')) {
          return json({
            items: [
              {
                id: 1,
                candidateId: 1,
                candidateName: 'Sara Ali',
                candidateEmail: 'sara@example.com',
                jobOpeningId: 1,
                openingNumber: 'OPEN-101',
                positionTitleEn: 'Backend Engineer',
                positionTitleAr: 'مهندس خلفي',
                status: 2,
                interviewsCount: 0,
                expectedSalary: 20000,
                expectedSalaryCurrencyCode: 'EGP',
                lastStatusChangedOn: '2026-12-01T00:00:00Z',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/recruitment/requisitions')) {
          return json({
            items: [
              {
                id: 1,
                requisitionNumber: 'REQ-2027-1',
                positionTitleEn: 'Backend Engineer',
                positionTitleAr: 'مهندس خلفي',
                branchNameEn: 'Cairo',
                branchNameAr: 'القاهرة',
                departmentNameEn: 'IT',
                departmentNameAr: 'تقنية',
                requestedPositions: 2,
                hiredPositions: 0,
                remainingPositions: 2,
                status: 3,
                businessReason: 'Growth',
                createdOn: '2026-12-01T00:00:00Z',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/recruitment/offers')) {
          return json({
            items: [
              {
                id: 1,
                employmentApplicationId: 1,
                candidateName: 'Sara Ali',
                positionTitleEn: 'Backend Engineer',
                positionTitleAr: 'مهندس خلفي',
                offeredSalary: 22000,
                currencyCode: 'EGP',
                payFrequency: 4,
                startDate: '2027-01-01',
                expiryDate: '2027-01-15',
                status: 1,
                createdOn: '2026-12-01T00:00:00Z',
              },
            ],
            metaData: meta(),
          });
        }
        if (p.endsWith('/recruitment/settings')) {
          return json({
            stages: [],
            rejectionReasons: [],
            sources: [],
            evaluationCriteria: [],
            general: {
              defaultCurrency: 'EGP',
              offerExpiryDays: 14,
              autoPublishOpening: false,
              enforceHeadcountCapacity: true,
              defaultProbationMonths: 3,
              enablePublicPortal: true,
            },
          });
        }
        if (
          p.endsWith('/staffing-request-options') ||
          p.endsWith('/branches/lookup') ||
          p.endsWith('/departments/lookup') ||
          p.endsWith('/positions/lookup')
        ) {
          return json([]);
        }
        return json({}, 404);
      });

      const page = await context.newPage();
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(`${origin}/recruitment`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('OPEN-101').first()).toBeVisible();
      await expect(page.getByText('Sara Ali').first()).toBeVisible();

      await page.getByRole('button', { name: t['recruitment.tabs.requisitions'] }).click();
      await expect(page.getByText('REQ-2027-1')).toBeVisible();

      await page.getByRole('button', { name: t['recruitment.tabs.offers'] }).click();
      await expect(page.getByText('Sara Ali').first()).toBeVisible();

      await page.getByRole('button', { name: t['recruitment.tabs.settings'] }).click();
      await expect(
        page.getByRole('heading', { name: t['recruitment.settings.generalTitle'] }),
      ).toBeVisible();

      assert.equal(errors.length, 0, `Page errors on ${language}/${width}: ${errors.join('; ')}`);
      await page.screenshot({
        path: path.join(output, `recruitment-${language}-${width}.png`),
        fullPage: false,
      });
      await context.close();
      console.log(`Recruitment passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
