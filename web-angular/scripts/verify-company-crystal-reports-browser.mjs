import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';
import { activateGridRowAction } from './support/grid-row-actions.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = 'https://localhost:4220';
const catalog = (name) =>
  JSON.parse(readFileSync(path.join(root, 'src/locales/generated', name + '.json'), 'utf8'));
const core = catalog('core');
const reporting = catalog('reporting');
const version = readFileSync(
  path.join(root, 'src/app/platform/localization/catalog.generated.ts'),
  'utf8',
).match(/[a-f0-9]{64}/)[0];

const company = { id: 1, companyCode: 'TEST', nameEn: 'Fixture Company', nameAr: 'شركة اختبار' };
const permissions = [
  'CrystalReports:View',
  'CrystalReports:Create',
  'CrystalReports:Upload',
  'CrystalReports:Publish',
  'CrystalReports:Download',
  'CrystalReports:Archive',
  'CrystalReports:ViewAccess',
  'CrystalReports:EditAccess',
];

const supportedEntities = [
  {
    entityKey: 'addresstypes',
    scope: 'tenant-company',
    filters: ['NameEn', 'NameAr'],
    contractSchemaVersion: 1,
    contractFingerprint: 'fp-addresstypes-1',
  },
  {
    entityKey: 'countries',
    scope: 'tenant-company',
    filters: ['NameEn'],
    contractSchemaVersion: 1,
    contractFingerprint: 'fp-countries-1',
  },
];

const roles = [
  { id: 'role-admin', name: 'Company Admin' },
  { id: 'role-viewer', name: 'Report Viewer' },
];

const browser = await chromium.launch();
try {
  for (const language of ['en', 'ar']) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 1440, height: 900 },
    ]) {
      const context = await browser.newContext({
        viewport,
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
      });
      await serveAngularFixtureBuild(context, root, origin);
      await context.addCookies(
        Object.entries({
          i18next: language,
          currentMode: viewport.width === 844 ? 'dark' : 'light',
        }).map(([name, value]) => ({ name, value, url: origin })),
      );

      let readOnly = false;
      let accessConflictOnce = true;
      let createdCalls = 0;
      let importCalls = 0;
      let versionUploads = 0;
      let revalidations = 0;
      let publishes = 0;
      let accessSaves = 0;
      let archives = 0;
      const errors = [];

      const seedReport = {
        id: '11111111-1111-4111-8111-111111111111',
        entityKey: 'addresstypes',
        reportKey: 'address-types-summary',
        displayName: 'Address Types Summary',
        summaryTitle: 'Address Types Summary',
        summarySubject: 'Directory report',
        description: 'Existing address types report',
        currentVersionNumber: 1,
        isPublished: true,
        isArchived: false,
        rowVersion: 'rv-1',
        createdOn: '2026-11-13T00:00:00Z',
        updatedOn: '2026-11-13T00:00:00Z',
        versions: [
          {
            id: 'ver-1',
            versionNumber: 1,
            originalFileName: 'address-types-summary.rpt',
            size: 4096,
            sha256: 'sha-ver-1',
            summaryTitle: 'Address Types Summary',
            summarySubject: 'Directory report',
            validationStatus: 'Valid',
            validationReason: null,
            validationContractSchemaVersion: 1,
            validationContractFingerprint: 'fp-addresstypes-1',
            isPublished: true,
            createdOn: '2026-11-13T00:00:00Z',
          },
        ],
        access: [{ roleId: 'role-admin', roleName: 'Company Admin', rights: ['Run', 'Download'] }],
      };

      const reports = [structuredClone(seedReport)];
      const candidates = [
        {
          sourceId: 'src-countries-1',
          entityKey: 'countries',
          reportKey: 'countries-directory',
          fileName: 'countries-directory.rpt',
          displayName: 'Countries Directory',
          subject: 'Deployed countries layout',
          size: 8192,
          sha256: 'sha-src-countries',
          lastModifiedUtc: '2026-11-13T00:00:00Z',
          isImportable: true,
          validationReason: null,
          isImported: false,
        },
      ];

      await context.route('**/api/**', async (route) => {
        try {
          const request = route.request();
          const url = new URL(request.url());
          const endpoint = url.pathname;
          const method = request.method();
          let status = 200;
          let body = {};

          if (endpoint.endsWith('/session') || endpoint.endsWith('/refresh')) {
            body = {
              isAuthenticated: true,
              user: {
                ...sessionFixture,
                roles: ['admin'],
                permissions,
                companies: [company],
                tenantReadOnly: readOnly,
              },
            };
          } else if (endpoint.endsWith('/runtime')) {
            body = { catalogVersion: version, revision: 0, overrides: [] };
          } else if (endpoint.endsWith('/modules/accessible')) {
            body = [
              {
                code: 'reporting',
                name: 'Reporting',
                isDefault: false,
                submodules: [
                  {
                    code: 'analytics',
                    name: 'Analytics',
                    entryPath: null,
                    requiredPermissions: [],
                  },
                ],
              },
            ];
          } else if (endpoint.endsWith('/csrf')) {
            body = { requestToken: 'crystal-fixture-token' };
          } else if (endpoint.endsWith('/realtime-token')) {
            status = 403;
          } else if (endpoint === '/api/v1/crystal-reports/supported-entities') {
            body = supportedEntities;
          } else if (endpoint === '/api/v1/crystal-reports/grant-role-options') {
            body = roles;
          } else if (endpoint === '/api/v1/crystal-reports/manage' && method === 'GET') {
            const entityKey = url.searchParams.get('entityKey') ?? '';
            const search = (url.searchParams.get('search') ?? '').toLowerCase();
            const statusFilter = url.searchParams.get('status') ?? '';
            const filtered = reports.filter((item) => {
              if (entityKey && item.entityKey !== entityKey) return false;
              if (
                search &&
                ![item.displayName, item.reportKey].some((value) =>
                  value.toLowerCase().includes(search),
                )
              )
                return false;
              if (statusFilter === 'published') return item.isPublished && !item.isArchived;
              if (statusFilter === 'draft') return !item.isPublished && !item.isArchived;
              if (statusFilter === 'archived') return item.isArchived;
              return true;
            });
            body = {
              items: filtered.map(({ versions: _v, access: _a, createdOn: _c, ...row }) => row),
              totalCount: filtered.length,
            };
          } else if (endpoint.startsWith('/api/v1/crystal-reports/manage/') && method === 'GET') {
            const id = endpoint.split('/').at(-1);
            const found = reports.find((item) => item.id === id);
            if (!found) status = 404;
            else body = found;
          } else if (endpoint === '/api/v1/crystal-reports/deployment-candidates') {
            const entityKey = url.searchParams.get('entityKey') ?? '';
            body = entityKey
              ? candidates.filter((candidate) => candidate.entityKey === entityKey)
              : candidates;
          } else if (
            endpoint === '/api/v1/crystal-reports/deployment-imports' &&
            method === 'POST'
          ) {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const payload = request.postDataJSON();
            const candidate = candidates.find((item) => item.sourceId === payload.sourceId);
            assert.ok(candidate);
            candidate.isImported = true;
            const imported = {
              id: '22222222-2222-4222-8222-222222222222',
              entityKey: candidate.entityKey,
              reportKey: candidate.reportKey,
              displayName: candidate.displayName,
              summaryTitle: candidate.displayName,
              summarySubject: candidate.subject,
              description: null,
              currentVersionNumber: 1,
              isPublished: false,
              isArchived: false,
              rowVersion: 'rv-import-1',
              createdOn: '2026-11-13T01:00:00Z',
              updatedOn: '2026-11-13T01:00:00Z',
              versions: [
                {
                  id: 'ver-import-1',
                  versionNumber: 1,
                  originalFileName: candidate.fileName,
                  size: candidate.size,
                  sha256: candidate.sha256,
                  summaryTitle: candidate.displayName,
                  summarySubject: candidate.subject,
                  validationStatus: 'Valid',
                  validationReason: null,
                  validationContractSchemaVersion: 1,
                  validationContractFingerprint: 'fp-countries-1',
                  isPublished: false,
                  createdOn: '2026-11-13T01:00:00Z',
                },
              ],
              access: [],
            };
            reports.push(imported);
            importCalls++;
            status = 201;
            body = imported;
          } else if (endpoint === '/api/v1/crystal-reports' && method === 'POST') {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            assert.match(request.postData() ?? '', /filename="new-custom.rpt"/);
            const created = {
              id: '33333333-3333-4333-8333-333333333333',
              entityKey: 'addresstypes',
              reportKey: 'custom-address-report',
              displayName: 'Custom Address Report',
              summaryTitle: 'Custom Address Report',
              summarySubject: null,
              description: 'Custom layout',
              currentVersionNumber: 1,
              isPublished: false,
              isArchived: false,
              rowVersion: 'rv-create-1',
              createdOn: '2026-11-13T02:00:00Z',
              updatedOn: '2026-11-13T02:00:00Z',
              versions: [
                {
                  id: 'ver-create-1',
                  versionNumber: 1,
                  originalFileName: 'new-custom.rpt',
                  size: 1024,
                  sha256: 'sha-create-1',
                  summaryTitle: 'Custom Address Report',
                  summarySubject: null,
                  validationStatus: 'Pending',
                  validationReason: null,
                  validationContractSchemaVersion: 1,
                  validationContractFingerprint: 'fp-addresstypes-1',
                  isPublished: false,
                  createdOn: '2026-11-13T02:00:00Z',
                },
              ],
              access: [],
            };
            reports.unshift(created);
            createdCalls++;
            status = 201;
            body = created;
          } else if (
            endpoint.endsWith('/versions') &&
            method === 'POST' &&
            endpoint.startsWith('/api/v1/crystal-reports/')
          ) {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const id = endpoint.split('/')[4];
            const found = reports.find((item) => item.id === id);
            assert.ok(found);
            const nextVersion = {
              id: 'ver-2',
              versionNumber: found.versions.length + 1,
              originalFileName: 'revision-2.rpt',
              size: 2048,
              sha256: 'sha-ver-2',
              summaryTitle: found.displayName + ' v2',
              summarySubject: null,
              validationStatus: 'NeedsRevalidation',
              validationReason: null,
              validationContractSchemaVersion: 1,
              validationContractFingerprint: 'fp-addresstypes-1',
              isPublished: false,
              createdOn: '2026-11-13T03:00:00Z',
            };
            found.versions.unshift(nextVersion);
            found.currentVersionNumber = nextVersion.versionNumber;
            versionUploads++;
            body = nextVersion;
          } else if (endpoint.endsWith('/revalidate') && method === 'POST') {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const parts = endpoint.split('/');
            const found = reports.find((item) => item.id === parts[4]);
            const ver = found?.versions.find((item) => item.id === parts[6]);
            assert.ok(ver);
            ver.validationStatus = 'Valid';
            revalidations++;
            body = ver;
          } else if (endpoint.endsWith('/publish') && method === 'POST') {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const parts = endpoint.split('/');
            const found = reports.find((item) => item.id === parts[4]);
            assert.ok(found);
            for (const ver of found.versions) ver.isPublished = ver.id === parts[6];
            found.isPublished = true;
            found.rowVersion = 'rv-pub-2';
            publishes++;
            body = found;
          } else if (endpoint.endsWith('/access') && method === 'PUT') {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const parts = endpoint.split('/');
            const found = reports.find((item) => item.id === parts[4]);
            assert.ok(found);
            if (accessConflictOnce) {
              accessConflictOnce = false;
              found.rowVersion = 'rv-refreshed';
              status = 409;
              body = { message: 'Conflict' };
            } else {
              const payload = request.postDataJSON();
              found.access = payload.grants.map((grant) => ({
                roleId: grant.roleId,
                roleName: roles.find((role) => role.id === grant.roleId)?.name ?? grant.roleId,
                rights: grant.rights,
              }));
              found.rowVersion = 'rv-access-2';
              accessSaves++;
              body = found.access;
            }
          } else if (endpoint.endsWith('/download') && method === 'GET') {
            return route.fulfill({
              status: 200,
              contentType: 'application/octet-stream',
              headers: {
                'Content-Disposition': 'attachment; filename="address-types-summary.rpt"',
              },
              body: Buffer.from('RPT-BINARY'),
            });
          } else if (endpoint.startsWith('/api/v1/crystal-reports/') && method === 'DELETE') {
            assert.equal(request.headers()['x-erp-xsrf'], 'crystal-fixture-token');
            const id = endpoint.split('/').at(-1);
            const found = reports.find((item) => item.id === id);
            assert.ok(found);
            found.isArchived = true;
            archives++;
            status = 204;
          } else {
            throw Error('Unexpected endpoint ' + method + ' ' + endpoint);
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
      const t = core[language];
      const text = (key) => reporting[language]['crystalReports.' + key];
      const workspace = page.getByTestId('tenant-crystal-reports-workspace');
      const row = (name) => workspace.locator('[data-collection-row]').filter({ hasText: name });
      const act = (name, action) =>
        activateGridRowAction(page, row(name), action, t['collections.rowActions']);
      const dialog = () => page.getByRole('dialog').last();

      try {
        await page.goto(origin + '/apps');
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.administration'] })
          .click();
        await page
          .locator('erp-launcher-tile a')
          .filter({ hasText: t['menu.crystalReportsManagement'] })
          .click();
        await expect(page).toHaveURL(/\/administration\/crystal-reports$/);
        await expect(row('Address Types Summary')).toBeVisible();

        // Create dialog: invalid submit keeps button enabled and reveals errors
        await page.locator('erp-page-header .primary-action button').click();
        await dialog().getByRole('button', { name: t['actions.create'], exact: true }).click();
        await expect(dialog().getByText(text('validation.entityRequired')).first()).toBeVisible();
        await expect(dialog().getByText(text('validation.fileRequired')).first()).toBeVisible();

        // Valid create
        await dialog()
          .getByRole('combobox', { name: text('entity') })
          .click();
        await page
          .getByRole('option', { name: text('entities.addresstypes'), exact: true })
          .click();
        await dialog().getByLabel(text('description')).fill('Custom layout');
        await dialog()
          .locator('input[type=file]')
          .setInputFiles({
            name: 'new-custom.rpt',
            mimeType: 'application/octet-stream',
            buffer: Buffer.from('RPT-CONTENT'),
          });
        await dialog().getByRole('button', { name: t['actions.create'], exact: true }).click();
        await expect(dialog()).toBeHidden();
        await expect(row('Custom Address Report')).toBeVisible();

        // Import existing deployment candidate
        await page
          .locator('erp-page-header')
          .getByRole('button', { name: text('importExisting'), exact: true })
          .click();
        await expect(dialog().getByText('Countries Directory')).toBeVisible();
        await dialog()
          .getByRole('button', { name: text('import'), exact: true })
          .click();
        await expect(dialog().getByText(text('imported')).first()).toBeVisible();
        await dialog()
          .getByRole('button', { name: t['actions.close'], exact: true })
          .first()
          .click();
        await expect(row('Countries Directory')).toBeVisible();

        // Filter by entity
        await workspace.getByRole('combobox', { name: text('entity') }).click();
        await page.getByRole('option', { name: text('entities.countries'), exact: true }).click();
        await expect(row('Countries Directory')).toBeVisible();
        await expect(row('Address Types Summary')).toHaveCount(0);
        await workspace.getByRole('combobox', { name: text('entity') }).click();
        await page
          .getByRole('option', {
            name: reporting[language]['globalTemplates.allEntities'],
            exact: true,
          })
          .click();

        // Detail dialog: Overview download, Versions upload/revalidate/publish, Permissions 409 + save
        await act('Address Types Summary', t['actions.view']);
        const downloadPromise = page.waitForEvent('download');
        await dialog()
          .getByRole('button', { name: text('download'), exact: true })
          .click();
        assert.equal((await downloadPromise).suggestedFilename(), 'address-types-summary.rpt');

        await dialog()
          .getByRole('tab', { name: text('versions'), exact: true })
          .click();
        await dialog()
          .locator('input[type=file]')
          .setInputFiles({
            name: 'revision-2.rpt',
            mimeType: 'application/octet-stream',
            buffer: Buffer.from('RPT-REV-2'),
          });
        await dialog()
          .getByRole('button', { name: text('upload'), exact: true })
          .click();
        await expect(dialog().getByText('v2', { exact: true })).toBeVisible();
        await dialog()
          .getByRole('button', { name: text('revalidate'), exact: true })
          .first()
          .click();
        await dialog()
          .getByRole('button', { name: text('publish'), exact: true })
          .first()
          .click();

        await dialog()
          .getByRole('tab', { name: text('permissions'), exact: true })
          .click();
        await dialog().getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect(dialog().getByText(text('conflictReloaded'))).toBeVisible();
        await dialog().getByRole('button', { name: t['actions.save'], exact: true }).click();
        await expect(dialog().getByText(text('conflictReloaded'))).toHaveCount(0);
        await dialog().getByRole('button', { name: t['actions.close'], exact: true }).click();

        // Archive report
        await act('Custom Address Report', text('archive'));
        await dialog()
          .getByRole('button', { name: text('archive'), exact: true })
          .click();
        await expect(row('Custom Address Report')).toBeVisible();
        await expect(row('Custom Address Report')).toContainText(text('archived'));

        // Read-only session hides write actions
        readOnly = true;
        await page.reload();
        await expect(row('Address Types Summary')).toBeVisible();
        await expect(page.locator('erp-page-header .primary-action button')).toHaveCount(0);
        await expect(
          page.locator('erp-page-header').getByRole('button', { name: text('importExisting') }),
        ).toHaveCount(0);

        assert.equal(createdCalls, 1);
        assert.equal(importCalls, 1);
        assert.equal(versionUploads, 1);
        assert.equal(revalidations, 1);
        assert.equal(publishes, 1);
        assert.equal(accessSaves, 1);
        assert.equal(archives, 1);
        assert.deepEqual(errors, []);
        console.log(
          'PASS company crystal reports ' + language + ' ' + viewport.width + '×' + viewport.height,
        );
      } catch (error) {
        throw new Error(errors.join(', '), { cause: error });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
