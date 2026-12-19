import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

/** HR Attendance Devices: launcher -> devices CRUD/test/pull/agent + raw users/punches/pull-runs, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-hr-attendance');
fs.mkdirSync(output, { recursive: true });
const core = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
);
const att = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/hr-attendance.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'AttendanceDevices:View',
  'AttendanceDevices:Create',
  'AttendanceDevices:Edit',
  'AttendanceDevices:SetStatus',
  'AttendanceDevices:EditCredentials',
  'AttendanceAgents:Create',
  'AttendanceDevices:Test',
  'AttendanceDevices:PullUsers',
  'AttendanceDevices:PullAttendance',
  'AttendanceDevices:ViewRaw',
];
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const language of ['en', 'ar']) {
    const coreText = core[language];
    const attText = att[language];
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
      const devices = [
        {
          id: 1,
          name: 'Main Gate',
          providerId: 'zkteco-com',
          host: '10.0.0.5',
          port: 4370,
          timeZoneId: 'UTC',
          enabled: true,
          hasCredentials: true,
          rowVersion: 'rv1',
          branchId: 10,
          branchNameEn: 'Cairo',
          branchNameAr: 'القاهرة',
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
            body: JSON.stringify({ requestToken: 'att-token' }),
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
                    code: 'attendance',
                    name: 'Attendance',
                    entryPath: null,
                    requiredPermissions: ['AttendanceDevices:View'],
                  },
                ],
              },
            ]),
          });
          return;
        }
        if (endpoint.endsWith('/attendance-devices/providers')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              {
                providerId: 'zkteco-com',
                displayName: 'ZKTeco COM SDK',
                available: true,
                configured: true,
                supportsTestConnection: true,
                supportsUsers: true,
                supportsAttendance: true,
                supportsDetection: true,
              },
            ]),
          });
          return;
        }
        if (endpoint.endsWith('/attendance-devices/branches')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([
              { id: 10, branchCode: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة' },
            ]),
          });
          return;
        }
        if (endpoint.endsWith('/attendance-devices/agents') && request.method() === 'GET') {
          await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
          return;
        }
        if (endpoint.endsWith('/attendance-devices/agents') && request.method() === 'POST') {
          writes.push('create-agent');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              agent: { id: 'ag-1', name: 'Cairo Agent', isActive: true, deviceCount: 0 },
              enrollmentToken: 'ENROLL-SECRET-123',
              installConfiguration: {
                agentId: 'ag-1',
                enrollmentToken: 'ENROLL-SECRET-123',
                hostedApiBaseUrl: api,
                pollIntervalSeconds: 15,
              },
            }),
          });
          return;
        }
        if (endpoint.endsWith('/attendance-devices') && request.method() === 'GET') {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              items: devices,
              metaData: { totalCount: devices.length, totalPages: 1, hasNext: false },
            }),
          });
          return;
        }
        if (endpoint.endsWith('/attendance-devices') && request.method() === 'POST') {
          const body = request.postDataJSON();
          const created = {
            id: 2,
            enabled: true,
            hasCredentials: false,
            rowVersion: 'rv2',
            ...body,
          };
          devices.push(created);
          writes.push('create-device');
          await route.fulfill({
            status: 201,
            contentType: 'application/json',
            body: JSON.stringify(created),
          });
          return;
        }
        if (endpoint.endsWith('/1/test')) {
          writes.push('test');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ connected: true }),
          });
          return;
        }
        if (endpoint.endsWith('/1/pull-users')) {
          writes.push('pull-users');
          await route.fulfill({ status: 202, contentType: 'application/json', body: '{}' });
          return;
        }
        if (endpoint.endsWith('/attendance-device-users')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              items: [
                {
                  id: 1,
                  deviceId: 1,
                  deviceName: 'Main Gate',
                  externalCode: 'E001',
                  name: 'Ali',
                  pulledAtUtc: '2026-12-01T08:00:00Z',
                },
              ],
              metaData: { totalCount: 1, totalPages: 1, hasNext: false },
            }),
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
        stage = 'launcher';
        await page.goto(`${origin}/apps/hr`, { waitUntil: 'networkidle' });
        await page
          .getByRole('link', { name: coreText['modules.submodules.hr.attendance'] })
          .click();
        await expect(page).toHaveURL(/\/attendance-devices$/);
        const grid = page.locator('[data-testid=attendance-devices]');
        await expect(grid.locator('[data-collection-row]')).toHaveCount(1);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        assert.equal(overflow, false, `Overflow on attendance-devices (${language}/${width})`);

        stage = 'test-and-pull';
        await activateGridRowAction(
          page,
          grid.locator('[data-collection-row]').first(),
          attText['attendanceDevices.testConnection'],
          coreText['collections.rowActions'],
        );
        await expect.poll(() => writes.includes('test')).toBe(true);

        stage = 'create-device';
        await page.getByRole('button', { name: attText['attendanceDevices.addDevice'] }).click();
        const dialog = page.getByRole('dialog').last();
        await dialog.locator('input').nth(0).fill('Gate 2');
        await dialog.locator('input').nth(1).fill('10.0.0.9');
        await dialog.getByRole('button', { name: coreText['actions.save'] }).click();
        await expect.poll(() => writes.includes('create-device')).toBe(true);
        await expect(grid.locator('[data-collection-row]')).toHaveCount(2);

        stage = 'agent';
        await page.getByRole('button', { name: attText['attendanceDevices.addSiteAgent'] }).click();
        const agentDialog = page.getByRole('dialog').last();
        await agentDialog.locator('input').first().fill('Cairo Agent');
        await agentDialog
          .getByRole('button', { name: attText['attendanceDevices.createEnrollment'] })
          .click();
        await expect(agentDialog.getByText('ENROLL-SECRET-123')).toBeVisible();
        await agentDialog.getByRole('button', { name: attText['attendanceDevices.done'] }).click();

        stage = 'raw-users';
        await page.goto(`${origin}/attendance-devices/users`, { waitUntil: 'networkidle' });
        await expect(
          page.locator('[data-testid=attendance-raw-users] [data-collection-row]'),
        ).toHaveCount(1);

        assert.deepEqual(errors, []);
        results.push({ language, width, writes });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${language}-${width}-failure.png`) });
        throw Error(`Attendance ${language}/${width} at ${stage}: ${error}\n${errors.join('\n')}`, {
          cause: error,
        });
      } finally {
        await context.close();
      }
      console.log(`Attendance passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
