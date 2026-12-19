import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

/** CRM Appointments workspace: launcher entry, month navigation, grid/cards, create/edit/delete, EN/AR, 390/1440. */
const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const api = process.env.ANGULAR_API_ORIGIN ?? 'https://shabanhrms.runasp.net';
const output = path.resolve(root, '../.codex-tmp/angular-crm-appointments');
fs.mkdirSync(output, { recursive: true });
const core = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
);
const crm = JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated/crm.json'), 'utf8'));
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'Appointments:View',
  'Appointments:Create',
  'Appointments:Edit',
  'Appointments:Delete',
];
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const language of ['en', 'ar']) {
    const coreText = core[language];
    const crmText = crm[language];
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
      const rows = [
        {
          id: 1,
          text: 'Initial Client Meeting',
          start: '2026-12-12T09:00:00.000Z',
          end: '2026-12-12T10:00:00.000Z',
          isAllDay: false,
        },
      ];
      let nextId = 2;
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
              user: {
                ...sessionFixture,
                userId: 'actor',
                roles: ['admin'],
                permissions,
              },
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
            body: JSON.stringify({ requestToken: 'crm-token' }),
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
                code: 'crm',
                name: 'CRM',
                isDefault: false,
                submodules: [
                  {
                    code: 'appointments',
                    name: 'Appointments',
                    entryPath: null,
                    requiredPermissions: ['Appointments:View'],
                  },
                ],
              },
            ]),
          });
          return;
        }
        if (endpoint.endsWith('/Appointments/GetAll')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(rows),
          });
          return;
        }
        if (endpoint.endsWith('/Appointments/Add')) {
          const payload = request.postDataJSON();
          const created = { id: nextId++, ...payload };
          rows.push(created);
          writes.push('create');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(created),
          });
          return;
        }
        if (endpoint.endsWith('/Appointments/Update')) {
          const payload = request.postDataJSON();
          const idx = rows.findIndex((item) => item.id === payload.id);
          if (idx >= 0) rows[idx] = { ...payload };
          writes.push('update');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(payload),
          });
          return;
        }
        if (endpoint.endsWith('/Appointments/Delete')) {
          const id = Number(url.searchParams.get('id'));
          const idx = rows.findIndex((item) => item.id === id);
          if (idx >= 0) rows.splice(idx, 1);
          writes.push('delete');
          await route.fulfill({ status: 204, body: '' });
          return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      });

      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });
      let stage = 'init';
      try {
        stage = 'launcher';
        await page.goto(`${origin}/apps/crm`, { waitUntil: 'networkidle' });
        await page.getByText(coreText['modules.submodules.crm.appointments']).first().click();
        await expect(page).toHaveURL(/\/appointments$/);

        const workspace = page.locator('[data-testid=appointments]');
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(1);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        assert.equal(
          overflow,
          false,
          `Horizontal overflow on /appointments (${language}/${width})`,
        );
        await page.screenshot({ path: path.join(output, `${language}-${width}-grid.png`) });

        stage = 'create';
        await page.getByRole('button', { name: crmText['appointments.addAppointment'] }).click();
        const dialog = page.getByRole('dialog').last();
        await dialog.getByRole('button', { name: crmText['appointments.saveChanges'] }).click();
        await expect(dialog.getByText(coreText['validation.required']).first()).toBeVisible();
        await dialog.locator('input').first().fill('Quarterly Sync');
        await dialog.getByRole('button', { name: crmText['appointments.saveChanges'] }).click();
        await expect.poll(() => writes.includes('create')).toBe(true);
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(2);

        stage = 'edit';
        const row = (text) => workspace.locator('[data-collection-row]').filter({ hasText: text });
        await activateGridRowAction(
          page,
          row('Quarterly Sync'),
          coreText['actions.edit'],
          coreText['collections.rowActions'],
        );
        const editDialog = page.getByRole('dialog').last();
        await editDialog.locator('input').first().fill('Quarterly Sync Updated');
        await editDialog.getByRole('button', { name: crmText['appointments.saveChanges'] }).click();
        await expect.poll(() => writes.includes('update')).toBe(true);
        await expect(row('Quarterly Sync Updated')).toHaveCount(1);

        stage = 'cards';
        await page.getByRole('button', { name: coreText['views.cards'], exact: true }).click();
        await expect(workspace.getByText('Quarterly Sync Updated')).toBeVisible();
        await page.getByRole('button', { name: coreText['views.grid'], exact: true }).click();
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(2);

        stage = 'delete';
        await activateGridRowAction(
          page,
          row('Quarterly Sync Updated'),
          coreText['actions.delete'],
          coreText['collections.rowActions'],
        );
        const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
        await confirm.getByRole('button', { name: coreText['actions.delete'] }).click();
        await expect.poll(() => writes.includes('delete')).toBe(true);
        await expect(workspace.locator('[data-collection-row]')).toHaveCount(1);

        assert.deepEqual(errors, []);
        results.push({ language, width, writes });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `${language}-${width}-failure.png`) });
        throw Error(
          `Appointments ${language}/${width} at ${stage}: ${error}\n${errors.join('\n')}`,
          {
            cause: error,
          },
        );
      } finally {
        await context.close();
      }
      console.log(`Appointments passed ${language}/${width}`);
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
