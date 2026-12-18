import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/angular-invitations');
fs.mkdirSync(output, { recursive: true });
const resource = (scope) =>
  JSON.parse(fs.readFileSync(path.join(root, `src/locales/generated/${scope}.json`), 'utf8'));
const core = resource('core');
const auth = resource('platform-auth');
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'UserInvitations:View',
  'UserInvitations:Create',
  'UserInvitations:Resend',
  'UserInvitations:Revoke',
  'Users:View',
  'Roles:View',
];
const company = {
  id: 1,
  companyCode: 'TEST',
  nameAr: 'شركة اختبار',
  nameEn: 'Fixture Company',
  isActive: true,
};
const invitation = {
  id: '6f17485c-3487-42a7-823d-03eadc7cc00a',
  firstName: 'Ada',
  lastName: 'Lovelace',
  userName: 'ada',
  email: 'ada@example.test',
  companyIds: [1],
  defaultCompanyId: 1,
  roles: ['user'],
  status: 'pending',
  expiresOn: '2026-12-31T00:00:00',
  createdOn: '2026-11-13T00:00:00Z',
  acceptedOn: null,
  revokedOn: null,
};

const browser = await chromium.launch({ headless: true });
try {
  for (const language of ['en', 'ar']) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 900, height: 640 },
      { width: 1440, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport,
        reducedMotion: 'reduce',
        ignoreHTTPSErrors: true,
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({
          i18next: language,
          currentMode: viewport.width === 900 ? 'dark' : 'light',
          themePalette: 'green',
        }).map(([name, value]) => ({ name, value, url: origin })),
      );
      const rows = [
        invitation,
        { ...invitation, id: 'b724229d-8c67-4f1e-931c-3964843bd8f6', status: 'accepted' },
      ];
      const writes = [];
      const errors = [];
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const endpoint = new URL(request.url()).pathname;
          let status = 200;
          let body = {};
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: { ...sessionFixture, roles: ['admin'], permissions, companies: [company] },
            };
          } else if (endpoint.endsWith('/runtime'))
            body = { catalogVersion: version, revision: 0, overrides: [] };
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'invitation-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/userinvitations/getAll')) body = rows;
          else if (endpoint.endsWith('/users/getCompanyOptions')) body = [company];
          else if (endpoint.endsWith('/roles/getAll'))
            body = [{ id: 'role-1', name: 'user', isDeleted: false }];
          else if (endpoint.endsWith('/userinvitations/create')) {
            assert.equal(request.method(), 'POST');
            assert.equal(request.headers()['x-erp-xsrf'], 'invitation-fixture');
            const payload = request.postDataJSON();
            assert.deepEqual(payload, {
              firstName: 'Huda',
              lastName: 'Nasser',
              userName: 'huda',
              email: 'huda@example.test',
              roles: ['user'],
              companyIds: [1],
              defaultCompanyId: 1,
            });
            body = { ...invitation, ...payload, id: 'b001d411-48d0-482b-b26e-5a7fb720bbee' };
            rows.push(body);
            writes.push('create');
          } else if (endpoint.endsWith('/resend/' + invitation.id)) {
            assert.equal(request.method(), 'POST');
            assert.equal(request.headers()['x-erp-xsrf'], 'invitation-fixture');
            body = invitation;
            writes.push('resend');
          } else if (endpoint.endsWith('/revoke/' + invitation.id)) {
            assert.equal(request.method(), 'DELETE');
            assert.equal(request.headers()['x-erp-xsrf'], 'invitation-fixture');
            rows.splice(0, 1);
            status = 204;
            writes.push('revoke');
          } else {
            status = 404;
            errors.push('Unexpected endpoint ' + endpoint);
          }
          await route.fulfill({
            status,
            contentType: 'application/json',
            body: status === 204 ? '' : JSON.stringify(body),
          });
        } catch (error) {
          errors.push(String(error));
          await route.abort().catch(() => {});
        }
      });

      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      const text = core[language];
      const labels = auth[language];
      const label = (key) => labels['users.' + key];
      const grid = page.getByTestId('company-invitations');
      const gridRows = grid.locator('[data-collection-row]');
      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: text['menu.administration'] })
          .click();
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: text['menu.invitationsManagement'] })
          .click();
        await expect(page).toHaveURL(origin + '/administration/invitations');
        if (viewport.width < 600) {
          const title = page.getByTestId('workspace-page-title');
          await expect(title).toHaveText(labels['invitations.title']);
          expect(
            await title.evaluate((element) => element.scrollWidth - element.clientWidth),
          ).toBeLessThanOrEqual(1);
        }
        await expect(gridRows).toHaveCount(1);
        await expect(gridRows.first()).toContainText(invitation.email);
        const footer = grid.locator('erp-collection-footer');
        const summary = footer.locator('.collection-page-report');
        await expect(summary).toBeInViewport();
        expect(
          await summary.evaluate((element) => element.scrollWidth - element.clientWidth),
        ).toBeLessThanOrEqual(1);
        for (const action of ['first', 'previous', 'next', 'last']) {
          await expect(
            footer.getByRole('button', { name: text['pagination.' + action], exact: true }),
          ).toBeDisabled();
        }
        if (viewport.width === 1440) {
          const nav = page.locator('.drawer-toggle button');
          const wasOpen = await nav.getAttribute('aria-expanded');
          await nav.click();
          await expect(nav).toHaveAttribute('aria-expanded', wasOpen === 'true' ? 'false' : 'true');
          await expect(gridRows.first()).toBeInViewport();
          await expect(summary).toBeInViewport();
          await nav.click();
        }
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-list.png`),
        });

        await page.locator('erp-page-header .primary-action button').click();
        const form = page.getByRole('dialog', { name: label('sendInvitation'), exact: true });
        const send = form.getByRole('button', { name: label('sendInvitation'), exact: true });
        await send.click();
        await expect(form.getByText(text['validation.required']).first()).toBeVisible();
        assert.deepEqual(writes, []);
        for (const [key, value] of Object.entries({
          firstName: 'Huda',
          lastName: 'Nasser',
          userName: 'huda',
          email: 'huda@example.test',
        }))
          await form
            .getByRole('textbox', { name: label(key) })
            .first()
            .fill(value);
        for (const [index, name] of [
          'user',
          language === 'ar' ? company.nameAr : company.nameEn,
        ].entries()) {
          const choice = form.locator('erp-multi-reference-field').nth(index).getByRole('combobox');
          await choice.press('ArrowDown');
          await page.getByRole('option', { name, exact: true }).click();
          await choice.press('Escape');
          await expect(page.locator('.p-multiselect-overlay')).toHaveCount(0);
        }
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-form.png`),
        });
        await send.click();
        await expect(form).toBeHidden();
        await expect(gridRows).toHaveCount(2);

        const row = gridRows.filter({ hasText: invitation.email });
        for (const action of ['resend', 'revoke']) {
          const name = label(action + 'Invitation');
          await activateGridRowAction(page, row, name, text['collections.rowActions']);
          const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
          await dialog.getByRole('button', { name, exact: true }).click();
          await expect(dialog).toBeHidden();
        }
        await expect(gridRows).toHaveCount(1);
        assert.deepEqual(writes, ['create', 'resend', 'revoke']);
        assert.deepEqual(errors, []);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
        );
        console.log(`PASS invitations ${language} ${viewport.width}×${viewport.height}`);
      } catch (error) {
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-failure.png`),
        });
        throw new Error(`Invitations ${language} ${viewport.width}: ${errors.join(', ')}`, {
          cause: error,
        });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
