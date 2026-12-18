import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/company-settings');
fs.mkdirSync(output, { recursive: true });
const resource = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, 'src/locales/generated', name + '.json'), 'utf8'));
const core = resource('core');
const auth = resource('platform-auth');
const geographyText = resource('platform-company-geography');
const catalogVersion = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const permissions = [
  'CompanyLocalizations:View',
  'CompanyLocalizations:Edit',
  'CompanyLocalizations:Reset',
  'CompanyLocalizations:SetDefault',
  'OfflineOperations:View',
  'OfflineOperations:Edit',
  'CompanyGeographicScope:View',
  'CompanyGeographicScope:Edit',
  'Localizations:View',
  'Localizations:Edit',
];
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
      const writes = [];
      const errors = [];
      let defaultLanguage = 'en';
      let textRevision = 0;
      let companyText = 'تحميل';
      let customized = false;
      let message = 'Fixture validation text';
      const region = {
        companyId: 1,
        registrationCountryId: 1,
        defaultCountryId: 1,
        countries: [
          { id: 1, nameEn: 'Egypt', nameAr: 'مصر', isSelected: true },
          { id: 2, nameEn: 'Tunisia', nameAr: 'تونس', isSelected: true },
        ],
      };
      const policy = {
        tenantId: sessionFixture.tenantId,
        companyId: 1,
        rowVersion: 'fixture-version',
        modes: { 'countries.read': 'online-only', 'workforce-plan.update-draft': 'online-only' },
        capabilities: [
          { id: 'countries.read', supportedModes: ['online-only', 'offline-read'] },
          { id: 'workforce-plan.update-draft', supportedModes: ['online-only', 'offline-draft'] },
        ],
      };
      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          const method = request.method();
          let status = 200;
          let body = {};
          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh'))
            body = {
              isAuthenticated: true,
              user: { ...sessionFixture, roles: ['admin'], permissions, companies: [company] },
            };
          else if (endpoint.endsWith('/runtime'))
            body = {
              tenantId: sessionFixture.tenantId,
              companyId: 1,
              defaultLanguage,
              catalogVersion,
              revision: textRevision,
              overrides: [],
            };
          else if (endpoint.endsWith('/csrf')) body = { requestToken: 'settings-fixture' };
          else if (endpoint.endsWith('/realtime-token')) status = 403;
          else if (endpoint.endsWith('/modules/accessible')) body = [];
          else if (endpoint.endsWith('/company-localizations/settings'))
            body = {
              tenantId: sessionFixture.tenantId,
              companyId: 1,
              defaultLanguage,
              revision: textRevision,
              languages: ['en', 'ar'],
              sources: [{ id: 'core', client: 'web', namespace: 'core' }],
              catalogVersions: { web: catalogVersion },
            };
          else if (endpoint.endsWith('/company-localizations/texts'))
            body = {
              revision: textRevision,
              catalogVersion,
              page: Number(url.searchParams.get('page')),
              pageSize: Number(url.searchParams.get('pageSize')),
              totalCount: 1,
              items: [
                {
                  key: 'common.loading',
                  baseValue: 'Loading',
                  targetValue: companyText,
                  shippedValue: 'تحميل',
                  isCustomized: customized,
                },
              ],
            };
          else if (endpoint.endsWith('/company-localizations/default')) {
            assert.equal(request.headers()['x-erp-xsrf'], 'settings-fixture');
            assert.deepEqual(request.postDataJSON(), { language: 'ar', expectedRevision: 0 });
            defaultLanguage = 'ar';
            textRevision++;
            status = 204;
            writes.push('default-language');
          } else if (
            endpoint.endsWith('/company-localizations/text') ||
            endpoint.endsWith('/company-localizations/reset')
          ) {
            assert.equal(request.headers()['x-erp-xsrf'], 'settings-fixture');
            const reset = endpoint.endsWith('/reset');
            assert.deepEqual(request.postDataJSON(), {
              source: 'core',
              language: 'ar',
              key: 'common.loading',
              expectedRevision: textRevision,
              ...(reset ? {} : { value: 'تحميل مخصص' }),
            });
            companyText = reset ? 'تحميل' : 'تحميل مخصص';
            customized = !reset;
            textRevision++;
            status = 204;
            writes.push(reset ? 'text-reset' : 'text-edit');
          } else if (endpoint.endsWith('/company-geographic-scope')) {
            if (method === 'PUT') {
              assert.equal(request.headers()['x-erp-xsrf'], 'settings-fixture');
              assert.deepEqual(request.postDataJSON(), {
                countryIds: [1, 2],
                registrationCountryId: 1,
                defaultCountryId: 2,
              });
              region.defaultCountryId = 2;
              writes.push('geography');
            }
            body = region;
          } else if (endpoint.endsWith('/offline-operations/policy')) {
            if (method === 'PUT') {
              assert.equal(request.headers()['x-erp-xsrf'], 'settings-fixture');
              assert.deepEqual(request.postDataJSON(), {
                rowVersion: policy.rowVersion,
                modes: {
                  'countries.read': 'offline-read',
                  'workforce-plan.update-draft': 'online-only',
                },
              });
              policy.modes['countries.read'] = 'offline-read';
              writes.push('offline');
            }
            body = policy;
          } else if (endpoint.includes('/localization/getLocalization/'))
            body = { 'Fixture.Required': message };
          else if (endpoint.endsWith('/localization/updateLocalizationKey')) {
            assert.equal(request.headers()['x-erp-xsrf'], 'settings-fixture');
            assert.deepEqual(request.postDataJSON(), {
              language: language === 'ar' ? 'ar-EG' : 'en-US',
              key: 'Fixture.Required',
              value: 'Revised validation text',
            });
            message = 'Revised validation text';
            status = 204;
            writes.push('message');
          } else throw Error('Unexpected endpoint ' + endpoint);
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
      const t = core[language];
      const a = auth[language];
      const g = geographyText[language];
      const tab = (name) => page.getByRole('tab', { name: t['menu.' + name], exact: true });
      try {
        await page.goto(origin + '/administration/settings?tab=company-localizations');
        await expect(tab('errorLogSettings')).toHaveCount(0);
        await expect(
          page.getByRole('tab', { name: t['settingsWorkspace.tabs.appearance'], exact: true }),
        ).toHaveCount(1);
        await expect(tab('companyLocalizations')).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByText('common.loading', { exact: true })).toBeVisible();
        await page
          .getByRole('combobox', { name: a['companyLocalizations.defaultLanguage'], exact: true })
          .click();
        await page
          .getByRole('option', { name: a['companyLocalizations.arabic'], exact: true })
          .click();
        await expect.poll(() => writes.includes('default-language')).toBe(true);
        const companyRow = page
          .locator('[data-collection-row]')
          .filter({ hasText: 'common.loading' });
        await activateGridRowAction(
          page,
          companyRow,
          a['companyLocalizations.edit'],
          t['collections.rowActions'],
        );
        const textDialog = page.getByRole('dialog').last();
        await textDialog.getByRole('textbox').fill('تحميل مخصص');
        await textDialog.getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect(companyRow).toContainText('تحميل مخصص');
        await activateGridRowAction(
          page,
          companyRow,
          a['companyLocalizations.reset'],
          t['collections.rowActions'],
        );
        await page
          .getByRole('dialog')
          .last()
          .getByRole('button', { name: a['companyLocalizations.reset'], exact: true })
          .click();
        await expect(companyRow).not.toContainText('تحميل مخصص');

        await tab('offlineOperations').click();
        await page
          .getByRole('combobox', {
            name: a['offlineOperations.capabilities.countriesRead'],
            exact: true,
          })
          .click();
        await page
          .getByRole('option', { name: a['offlineOperations.modes.offlineRead'], exact: true })
          .click();
        await page.getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect.poll(() => writes.includes('offline')).toBe(true);
        await expect(
          page.getByRole('button', { name: t['actions.save'], exact: true }),
        ).toBeEnabled();

        await tab('companyGeographicScope').click();
        await expect(
          page.getByText(g['companyGeographicScope.selectionSectionTitle'], { exact: true }),
        ).toBeVisible();
        await page
          .getByRole('combobox', {
            name: g['companyGeographicScope.defaultOperatingCountry'],
            exact: true,
          })
          .click();
        await page
          .getByRole('option', { name: language === 'ar' ? 'تونس' : 'Tunisia', exact: true })
          .click();
        await page
          .getByRole('button', { name: g['companyGeographicScope.save'], exact: true })
          .click();
        await expect.poll(() => writes.includes('geography')).toBe(true);
        await expect(
          page.getByRole('button', { name: g['companyGeographicScope.save'], exact: true }),
        ).toBeEnabled();
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-geography.png`),
        });
        await tab('localizationMessages').click();
        const messageRow = page
          .locator('[data-collection-row]')
          .filter({ hasText: 'Fixture.Required' });
        await activateGridRowAction(
          page,
          messageRow,
          t['actions.edit'],
          t['collections.rowActions'],
        );
        const dialog = page.getByRole('dialog').last();
        await dialog.getByRole('textbox').fill('Revised validation text');
        await dialog.getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect(dialog).toBeHidden();
        await expect(messageRow).toContainText('Revised validation text');
        assert.deepEqual(writes, [
          'default-language',
          'text-edit',
          'text-reset',
          'offline',
          'geography',
          'message',
        ]);
        assert.deepEqual(errors, []);
        console.log(`PASS company settings ${language} ${viewport.width}×${viewport.height}`);
      } catch (error) {
        await page.screenshot({
          path: path.join(output, `${language}-${viewport.width}-failure.png`),
        });
        throw new Error(`Company settings ${language} ${viewport.width}: ${errors.join(', ')}`, {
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
