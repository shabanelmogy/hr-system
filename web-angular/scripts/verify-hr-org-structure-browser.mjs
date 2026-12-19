import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

/** HR Organizational Structure: hub + 6 resources, departments CRUD, job-descriptions approve, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-hr-org-structure');
fs.mkdirSync(output, { recursive: true });
const core = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
);
const hr = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/hr-org-structure.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'OrganizationalStructure:View',
  'OrganizationalStructure:Create',
  'OrganizationalStructure:Edit',
  'OrganizationalStructure:Archive',
  'OrganizationalStructure:Restore',
  'OrganizationalStructure:ApproveJobDescriptions',
];
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const language of ['en', 'ar']) {
    const coreText = core[language];
    const hrText = hr[language];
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
      const departments = [
        {
          id: 1,
          resource: 'departments',
          code: 'ENG',
          nameEn: 'Engineering',
          nameAr: 'الهندسة',
          isDeleted: false,
          isCentralized: false,
          branchId: 10,
          branchNameEn: 'Cairo',
          branchNameAr: 'القاهرة',
        },
      ];
      const jobDescriptions = [
        {
          id: 20,
          resource: 'job-descriptions',
          code: 'JD-1',
          nameEn: 'Backend Engineer',
          nameAr: 'مهندس خلفية',
          isDeleted: false,
          version: '1.0',
          jobDescriptionStatus: 0,
        },
      ];
      const writes = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        assert.equal(url.origin, api);
        const endpoint = url.pathname;
        if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              isAuthenticated: true,
              user: { ...sessionFixture, userId: 'actor', roles: ['admin'], permissions },
            }),
          });
          return;
        }
        if (endpoint.endsWith('/runtime')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ catalogVersion: version, revision: 0, overrides: [] }),
          });
          return;
        }
        if (endpoint.endsWith('/csrf')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ requestToken: 'org-token' }),
          });
          return;
        }
        if (endpoint.endsWith('/realtime-token')) {
          await route.fulfill({ status: 403, body: '{}' });
          return;
        }
        if (endpoint.endsWith('/modules/accessible')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                code: 'hr',
                name: 'HR',
                isDefault: true,
                submodules: [
                  {
                    code: 'basic-data',
                    name: 'Basic Data',
                    entryPath: null,
                    requiredPermissions: ['OrganizationalStructure:View'],
                  },
                ],
              },
            ]),
          });
          return;
        }
        if (endpoint.endsWith('/branches/lookup')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([{ id: 10, code: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة' }]),
          });
          return;
        }
        if (endpoint.endsWith('/cost-centers/lookup')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([{ id: 30, code: 'CC-1', nameEn: 'Main', nameAr: 'رئيسي' }]),
          });
          return;
        }
        if (endpoint.includes('/lookup')) {
          await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
          return;
        }
        if (endpoint.endsWith('/departments') && request.method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              items: departments,
              metaData: { totalCount: departments.length, totalPages: 1, hasNext: false },
            }),
          });
          return;
        }
        if (endpoint.endsWith('/departments/1') && request.method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(departments[0]),
          });
          return;
        }
        if (endpoint.endsWith('/departments') && request.method() === 'POST') {
          const body = request.postDataJSON();
          const created = { id: 2, resource: 'departments', isDeleted: false, ...body };
          departments.push(created);
          writes.push('create-department');
          await route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(created),
          });
          return;
        }
        if (endpoint.endsWith('/job-descriptions') && request.method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              items: jobDescriptions,
              metaData: { totalCount: jobDescriptions.length, totalPages: 1, hasNext: false },
            }),
          });
          return;
        }
        if (endpoint.endsWith('/job-descriptions/20') && request.method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(jobDescriptions[0]),
          });
          return;
        }
        if (endpoint.endsWith('/job-descriptions/20/approve')) {
          jobDescriptions[0].jobDescriptionStatus = 1;
          writes.push('approve-jd');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(jobDescriptions[0]),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            items: [],
            metaData: { totalCount: 0, totalPages: 1, hasNext: false },
          }),
        });
      });

      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });
      let stage = 'init';
      try {
        stage = 'hub';
        await page.goto(`${origin}/basic-data/organizational-structure`, {
          waitUntil: 'networkidle',
        });
        await expect(
          page.getByRole('link', { name: hrText['organizationalStructure.resources.departments'] }),
        ).toBeVisible();
        await expect(
          page.getByRole('link', { name: hrText['organizationalStructure.resources.positions'] }),
        ).toBeVisible();

        stage = 'departments';
        await page
          .getByRole('link', { name: hrText['organizationalStructure.resources.departments'] })
          .click();
        await expect(page).toHaveURL(/\/departments$/);
        const deptGrid = page.locator('[data-testid=org-departments]');
        await expect(deptGrid.locator('[data-collection-row]')).toHaveCount(1);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        assert.equal(overflow, false, `Horizontal overflow on departments (${language}/${width})`);

        stage = 'create-department';
        await page.getByRole('button', { name: coreText['actions.add'] }).click();
        const dialog = page.getByRole('dialog').last();
        const inputs = dialog.locator('input');
        await inputs.nth(0).fill('FIN');
        await inputs.nth(1).fill('المالية');
        await inputs.nth(2).fill('Finance');
        await dialog.locator('[role=switch], input[type=checkbox]').first().click();
        await dialog.getByRole('button', { name: coreText['actions.save'] }).click();
        await expect.poll(() => writes.includes('create-department')).toBe(true);
        await expect(deptGrid.locator('[data-collection-row]')).toHaveCount(2);

        stage = 'job-descriptions';
        await page.goto(`${origin}/basic-data/organizational-structure/job-descriptions`, {
          waitUntil: 'networkidle',
        });
        const jdGrid = page.locator('[data-testid=org-job-descriptions]');
        await expect(jdGrid.locator('[data-collection-row]')).toHaveCount(1);
        await activateGridRowAction(
          page,
          jdGrid.locator('[data-collection-row]').first(),
          hrText['organizationalStructure.decision.approve'],
          coreText['collections.rowActions'],
        );
        const approveDialog = page.getByRole('dialog').last();
        await approveDialog
          .getByRole('button', { name: hrText['organizationalStructure.decision.approve'] })
          .click();
        await expect.poll(() => writes.includes('approve-jd')).toBe(true);

        assert.deepEqual(errors, []);
        results.push({ language, width, writes });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${language}-${width}-failure.png`) });
        throw Error(
          `OrgStructure ${language}/${width} at ${stage}: ${error}\n${errors.join('\n')}`,
          { cause: error },
        );
      } finally {
        await context.close();
      }
      console.log(`OrgStructure passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
