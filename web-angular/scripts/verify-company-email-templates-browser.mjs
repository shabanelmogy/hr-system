import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-email-templates');
fs.mkdirSync(output, { recursive: true });
const core = JSON.parse(
  fs.readFileSync(path.join(root, 'src/locales/generated/core.json'), 'utf8'),
);
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const endpoint = '/api/v1/company-email-templates';
const id = 'user-invitation';
const standardBody =
  '<h2>Invitation</h2><p>Hello {FIRST_NAME}</p><p><a href="{ACTION_URL}">Continue</a></p>';
const standardSubject = 'ERP invitation';
const updatedSubject = 'Updated invitation {FIRST_NAME}';
const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };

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
        }).map(([name, value]) => ({ name, value, url: origin })),
      );
      const t = core[language];
      const errors = [];
      const actions = [];
      let revision = 0;
      let subject = standardSubject;
      let bodyHtml = standardBody;
      let readOnly = false;
      let conflict = true;
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const pathname = url.pathname;
          let status = 200;
          let body;
          if (pathname.endsWith('/session') || pathname.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: {
                ...sessionFixture,
                roles: ['admin'],
                permissions: [
                  'CompanyEmailTemplates:View',
                  ...(!readOnly
                    ? ['CompanyEmailTemplates:Edit', 'CompanyEmailTemplates:Reset']
                    : []),
                ],
                companies: [company],
              },
            };
          } else if (pathname.endsWith('/runtime')) {
            body = {
              tenantId: sessionFixture.tenantId,
              companyId: 1,
              defaultLanguage: language,
              catalogVersion: version,
              revision: 0,
              overrides: [],
            };
          } else if (pathname.endsWith('/csrf')) body = { requestToken: 'email-fixture' };
          else if (pathname.endsWith('/realtime-token')) status = 403;
          else if (pathname.endsWith('/modules/accessible')) body = [];
          else if (pathname === endpoint) {
            const row = {
              id,
              nameEn: 'User invitation',
              nameAr: 'دعوة مستخدم',
              language: url.searchParams.get('language'),
              subject,
              body: bodyHtml,
              isCustomized: subject !== standardSubject,
              revision,
              variables: [
                {
                  token: '{FIRST_NAME}',
                  nameEn: 'First name',
                  nameAr: 'الاسم الأول',
                  sample: 'Alex',
                  subjectAllowed: true,
                  required: false,
                },
                {
                  token: '{ACTION_URL}',
                  nameEn: 'Action URL',
                  nameAr: 'رابط الإجراء',
                  sample: 'Example',
                  subjectAllowed: false,
                  required: true,
                },
              ],
            };
            const search = url.searchParams.get('search') ?? '';
            const items =
              (url.searchParams.get('status') === 'customized' && !row.isCustomized) ||
              (search && !row.subject.includes(search))
                ? []
                : [row];
            body = {
              items,
              totalCount: items.length,
              page: Number(url.searchParams.get('page')),
              pageSize: Number(url.searchParams.get('pageSize')),
              revision,
            };
          } else if (pathname.startsWith(endpoint + '/' + id)) {
            assert.equal(request.headers()['x-erp-xsrf'], 'email-fixture');
            const draft = request.postDataJSON();
            if (pathname.endsWith('/preview')) {
              actions.push('preview');
              if (readOnly) assert.deepEqual(Object.keys(draft), ['language']);
              else {
                assert.equal(draft.subject, updatedSubject);
                assert.match(draft.body, /<strong>Revised<\/strong>/);
                assert.match(draft.body, /href="\{ACTION_URL\}"/);
              }
              body = {
                subject: (draft.subject ?? subject).replace('{FIRST_NAME}', 'Alex'),
                html: '<html><body><p>Hello Alex</p><a href="https://example.invalid">Continue</a></body></html>',
                text: 'Hello Alex',
              };
            } else if (pathname.endsWith('/reset')) {
              assert.equal(request.method(), 'POST');
              assert.deepEqual(draft, { language, expectedRevision: revision });
              actions.push('reset');
              subject = standardSubject;
              bodyHtml = standardBody;
              revision++;
              status = 204;
            } else {
              assert.equal(request.method(), 'PUT');
              assert.equal(draft.expectedRevision, revision);
              assert.equal(draft.language, language);
              assert.equal(draft.subject, updatedSubject);
              assert.match(draft.body, /href="\{ACTION_URL\}"/);
              revision++;
              if (conflict) {
                conflict = false;
                actions.push('conflict');
                status = 409;
              } else {
                subject = draft.subject;
                bodyHtml = draft.body;
                actions.push('save');
                status = 204;
              }
            }
          } else {
            status = 404;
            errors.push('Unexpected endpoint ' + pathname);
          }
          await route.fulfill({
            status,
            contentType: 'application/json',
            body: status === 204 ? '' : JSON.stringify(body ?? {}),
          });
        } catch (error) {
          errors.push(String(error));
          await route.abort().catch(() => {});
        }
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      const row = page
        .locator('[data-collection-row]')
        .filter({ hasText: language === 'en' ? 'User invitation' : 'دعوة مستخدم' });
      const open = (command) =>
        activateGridRowAction(
          page,
          row,
          t['emailTemplates.' + command],
          t['collections.rowActions'],
        );
      const dialog = page.getByRole('dialog').first();
      const subjectField = dialog.getByRole('textbox', {
        name: t['emailTemplates.subject'],
        exact: true,
      });
      const rich = dialog.getByRole('textbox', { name: t['emailTemplates.body'], exact: true });
      const save = () =>
        dialog.getByRole('button', { name: t['actions.save'], exact: true }).click();
      const enterDraft = async () => {
        await subjectField.fill(updatedSubject);
        await rich.press('ControlOrMeta+a');
        await page.keyboard.insertText('Revised');
        await rich.press('ControlOrMeta+a');
        await dialog.getByRole('button', { name: t['richText.bold'], exact: true }).click();
        await rich.press('End');
        await rich.press('Enter');
        await dialog.getByRole('button', { name: '{ACTION_URL}', exact: true }).click();
        await expect(rich.locator('a')).toHaveAttribute('href', '{ACTION_URL}');
      };
      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.administration'] })
          .click();
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.emailTemplates'] })
          .click();
        await expect(page).toHaveURL(origin + '/administration/email-templates');
        await expect(row).toHaveCount(1);
        const filter = page.getByRole('button', { name: t['navigation.filter'], exact: true });
        await filter.click();
        const statusFilter = page.getByRole('combobox', {
          name: t['emailTemplates.status'],
          exact: true,
        });
        await statusFilter.click();
        await page
          .getByRole('option', { name: t['emailTemplates.customized'], exact: true })
          .click();
        await expect(row).toHaveCount(0);
        await statusFilter.click();
        await page.getByRole('option', { name: t['emailTemplates.all'], exact: true }).click();
        await expect(row).toHaveCount(1);
        await open('edit');
        await expect(rich.locator('a')).toHaveAttribute('href', '{ACTION_URL}');
        await expect(rich).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
        await dialog
          .getByRole('button', { name: t['actions.generateMockData'], exact: true })
          .click();
        await expect(subjectField).toHaveValue(/\{FIRST_NAME\}/);
        await expect(rich.locator('a')).toHaveAttribute('href', '{ACTION_URL}');
        await subjectField.fill('');
        await save();
        await expect(subjectField).toBeFocused();
        await expect(
          dialog.getByText(t['emailTemplates.subjectValidation'], { exact: true }).last(),
        ).toBeVisible();
        await enterDraft();
        await dialog
          .getByRole('button', { name: t['emailTemplates.preview'], exact: true })
          .click();
        const frame = page.frameLocator('erp-inert-html-preview iframe');
        await expect(frame.getByText('Hello Alex')).toBeVisible();
        await expect(frame.locator('a[href]')).toHaveCount(0);
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-preview.png`),
        });
        await subjectField.fill(updatedSubject + '!');
        await expect(
          dialog.getByText(t['emailTemplates.previewOutdated'], { exact: true }),
        ).toBeVisible();
        await subjectField.fill(updatedSubject);
        await save();
        await expect(
          dialog.getByText(t['emailTemplates.operationFailed'], { exact: true }),
        ).toBeVisible();
        await expect(subjectField).toHaveValue(updatedSubject);
        await dialog.getByRole('button', { name: t['emailTemplates.reload'], exact: true }).click();
        const discard = page.getByRole('dialog').last();
        await discard
          .getByRole('button', { name: t['messages.discardChanges'], exact: true })
          .click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await open('edit');
        await enterDraft();
        await save();
        await expect(row).toContainText(updatedSubject);
        await open('reset');
        await dialog.getByRole('button', { name: t['emailTemplates.reset'], exact: true }).click();
        await expect(row).toContainText(standardSubject);
        readOnly = true;
        await page.reload();
        await open('view');
        await expect(subjectField).toHaveAttribute('readonly', '');
        await expect(
          dialog.getByRole('button', { name: t['actions.save'], exact: true }),
        ).toHaveCount(0);
        await dialog
          .getByRole('button', { name: t['emailTemplates.preview'], exact: true })
          .click();
        await expect(frame.getByText('Hello Alex')).toBeVisible();
        assert.deepEqual(actions, ['preview', 'conflict', 'save', 'reset', 'preview']);
        assert.deepEqual(errors, []);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
          false,
        );
        console.log(
          `PASS company email templates ${language} ${viewport.width}×${viewport.height}`,
        );
      } catch (error) {
        await page
          .screenshot({ path: path.join(output, `${language}-${viewport.width}-failure.png`) })
          .catch(() => {});
        throw new Error(`Email templates ${language} ${viewport.width}: ${errors.join(', ')}`, {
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
