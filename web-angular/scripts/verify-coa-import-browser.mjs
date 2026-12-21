import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { sessionFixture } from '../src/app/platform/auth/auth.fixture.ts';
import { serveAngularFixtureBuild } from './angular-build-browser-fixture.mjs';

const root = path.resolve(import.meta.dirname, '..');
const origin = process.env.ANGULAR_PREVIEW_ORIGIN ?? 'https://localhost:4220';
const output = path.resolve(root, '../.codex-tmp/coa-import');
fs.mkdirSync(output, { recursive: true });
const version = fs
  .readFileSync(path.join(root, 'src/app/platform/localization/catalog.generated.ts'), 'utf8')
  .match(/[a-f0-9]{64}/)[0];
const browser = await chromium.launch();
const csv = (lines, header = 'Code,NameAr,NameEn') => ({
  name: 'accounts.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from(['\ufeff' + header, ...lines].join('\r\n')),
});
const valid = csv(
  Array.from({ length: 13 }, (_, i) =>
    [
      100 + i,
      'حساب ' + i,
      'Account ' + i,
      'Asset / أصول',
      'Yes / نعم',
      'Allowed / مسموح',
      'Any currency / أي عملة',
    ].join(','),
  ),
  'Code,NameAr,NameEn,AccountType,AllowPosting,ManualPostingPolicy,CurrencyPolicy',
);
async function exercise(language, width, height, mode) {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
    viewport: { width, height },
    hasTouch: width < 900,
  });
  await serveAngularFixtureBuild(context, root, origin);
  await context.addCookies(
    Object.entries({ i18next: language, currentMode: mode, themePalette: 'green' }).map(
      ([name, value]) => ({ name, value, url: origin }),
    ),
  );
  let submitted;
  const errors = [];
  await context.route('**/api/**', async (route) => {
    const p = new URL(route.request().url()).pathname;
    const json = (body, status = 200) => route.fulfill({ status, json: body });
    if (p.endsWith('/session') || p.endsWith('/refresh'))
      return json({
        isAuthenticated: true,
        user: {
          ...sessionFixture,
          userId: 'actor',
          roles: ['admin'],
          permissions: ['Accounts:View', 'Accounts:Create', 'Currencies:View'],
        },
      });
    if (p.endsWith('/runtime'))
      return json({ catalogVersion: version, revision: 0, overrides: [] });
    if (p.endsWith('/csrf')) return json({ requestToken: 'fixture' });
    if (p.endsWith('/realtime-token')) return json({}, 403);
    if (p.endsWith('/modules/accessible'))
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
              requiredPermissions: ['Accounts:View'],
            },
          ],
        },
      ]);
    if (p.endsWith('/accounts/import')) {
      submitted = route.request().postDataJSON();
      return json({ importedCount: submitted.rows.length, accounts: [], diagnostics: [] });
    }
    if (p.endsWith('/accounts/tree') || p.endsWith('/accounts/lookup'))
      return json([
        {
          id: 1,
          code: '1',
          nameAr: 'الأصول',
          nameEn: 'Assets',
          accountType: 1,
          allowPosting: false,
          children: [],
        },
      ]);
    if (p.endsWith('/accounts') || p.endsWith('/currencies'))
      return json({
        items: [],
        metaData: { currentPage: 1, pageSize: 25, totalCount: 0, totalPages: 0 },
      });
    return json({});
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const photo = async (name) =>
    page.screenshot({
      path: path.join(output, [language, width, mode, name].join('-') + '.png'),
      animations: 'disabled',
    });
  try {
    await page.goto(origin + '/finance/ledger-setup/accounts');
    const open = page.locator('.tree-toolbar-actions button').last();
    await open.click({ timeout: 8000 });
    const dlg = page.getByRole('dialog');
    const action = (name) => dlg.locator('[data-testid="import-' + name + '"] button');
    const choose = async (upload) => {
      const picker = page.waitForEvent('filechooser');
      await action('choose').click();
      await (await picker).setFiles(upload);
    };
    const grid = dlg.locator('erp-data-table');
    const rows = grid.locator('tr[data-collection-row]');
    const footer = grid.locator('erp-collection-footer');
    const count = footer.locator('.record-count');
    const nav = footer.locator('.record-controls button');
    const at = async (n) =>
      expect(count).toHaveText(
        new Intl.NumberFormat(language).format(n) +
          ' / ' +
          new Intl.NumberFormat(language).format(13),
      );
    await expect(action('submit')).toBeDisabled();
    const templatePreset = dlg.locator('[data-testid="import-template-preset"]');
    await expect(templatePreset).toBeVisible();
    await templatePreset.getByRole('combobox').click();
    await page.getByRole('listbox').getByRole('option').nth(1).click();
    const templateDownload = page.waitForEvent('download');
    await action('template').click();
    const downloaded = await templateDownload;
    assert.equal(downloaded.suggestedFilename(), 'chart-of-accounts-saudi-template.xlsx');
    const downloadedPath = await downloaded.path();
    assert.ok(downloadedPath);
    const templateBook = XLSX.read(fs.readFileSync(downloadedPath), { type: 'buffer' });
    assert.deepEqual(templateBook.SheetNames, ['Accounts', 'Instructions', '_Lists']);
    const templateRows = XLSX.utils.sheet_to_json(templateBook.Sheets.Accounts, { defval: '' });
    assert.equal(templateRows[0].Code, '1');
    assert.equal(templateRows[0].NameAr, 'الأصول');
    assert.equal(templateRows[0].AccountType, 'Asset / أصول');
    assert.equal(templateRows[0].AllowPosting, 'No / لا');
    assert.equal(
      templateBook.Workbook?.Sheets?.find((sheet) => sheet.name === '_Lists')?.Hidden,
      1,
    );
    const validationBook = new ExcelJS.Workbook();
    await validationBook.xlsx.load(fs.readFileSync(downloadedPath));
    const validations = validationBook.getWorksheet('Accounts').dataValidations.model;
    assert.equal(validations.E2.type, 'list');
    assert.equal(validations.F2.type, 'list');
    assert.equal(validations.E2.formulae[0], 'CoaAccountTypes');
    assert.equal(validations.H2.formulae[0], 'CoaCurrencyPolicies');
    assert.equal(validationBook.getWorksheet('_Lists').state, 'hidden');
    await choose({
      name: downloaded.suggestedFilename(),
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: fs.readFileSync(downloadedPath),
    });
    await expect(rows).toHaveCount(5);
    await expect(action('clear')).toBeEnabled();
    await action('clear').click();
    for (const name of ['choose', 'template', 'submit', 'clear']) {
      await expect(action(name)).toHaveAccessibleName(/.+/);
      await expect(action(name)).toBeInViewport({ ratio: 1 });
    }
    await expect(dlg.locator('.summary-tile')).toHaveCount(5);
    await expect(dlg.locator('input[type=file]')).toHaveCount(1);
    await expect(dlg.locator('input[type=file]')).toBeHidden();
    await photo('empty');
    const requirements = dlg.locator('summary');
    await requirements.press('Enter');
    await expect(dlg.locator('.requirements-content')).toContainText('CSV');
    await requirements.press('Enter');
    await choose(csv(['A,أول,First', ',,', 'a,ثان,Second', ',ثالث,Third']));
    await expect(rows).toHaveCount(3);
    await expect(rows.last().locator('td').first()).toHaveText('5');
    await expect(action('submit')).toBeDisabled();
    await expect(dlg.locator('[role=alert]')).toBeVisible();
    await photo('invalid');
    await action('clear').click();
    await expect(grid).toHaveCount(0);
    await expect(dlg.locator('[role=alert]')).toHaveCount(0);
    await choose(valid);
    await expect(rows).toHaveCount(5);
    await expect(action('submit')).toBeEnabled();
    await at(1);
    await expect(nav).toHaveCount(4);
    await expect(nav.first()).toBeDisabled();
    await expect(nav.nth(1)).toBeDisabled();
    await footer.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }));
    await photo('grid');
    await expect(footer).toBeInViewport({ ratio: 0.999 });
    const issues = await dlg.evaluate((dialog) => {
      const failures = [];
      for (const node of dialog.querySelectorAll(
        '.p-dialog-content,.dialog-body,.dialog-actions,.import-workspace,.record-count,.page-count,.summary-tile',
      )) {
        if (node.scrollWidth > node.clientWidth + 1) failures.push('overflow ' + node.className);
      }
      for (const label of dialog.querySelectorAll('.summary-tile header span:first-child'))
        if (label.scrollWidth > label.clientWidth + 1)
          failures.push('clipped metric ' + label.textContent);
      const controls = Array.from(
        dialog.querySelectorAll(
          '.record-controls button,.record-count,.page-count,erp-collection-footer erp-option-select',
        ),
      );
      const boxes = controls.map((el) => el.getBoundingClientRect());
      for (const [i, box] of boxes.entries()) {
        if (!box.width || !box.height) failures.push('hidden control ' + i);
        for (const other of boxes.slice(i + 1)) {
          if (
            Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
            Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
          )
            failures.push('overlap ' + i);
        }
        for (let parent = controls[i].parentElement; parent; parent = parent.parentElement) {
          const css = getComputedStyle(parent),
            bounds = parent.getBoundingClientRect();
          if (
            (css.overflowY !== 'visible' &&
              (box.top < bounds.top - 1 || box.bottom > bounds.bottom + 1)) ||
            (css.overflowX !== 'visible' &&
              (box.left < bounds.left - 1 || box.right > bounds.right + 1))
          )
            failures.push('clipped by ' + parent.className);
        }
      }
      return failures;
    });
    assert.deepEqual(issues, []);
    await rows.first().press('End');
    await at(5);
    await nav.nth(2).press('Enter');
    await at(6);
    await rows.first().press('ArrowUp');
    await at(5);
    await nav.last().click();
    await at(13);
    await expect(nav.nth(2)).toBeDisabled();
    await expect(nav.last()).toBeDisabled();
    await nav.first().press('Enter');
    await at(1);
    await footer.getByRole('combobox').click();
    await page.getByRole('listbox').getByRole('option').nth(1).click();
    await expect(rows).toHaveCount(10);
    await action('submit').click();
    await expect(dlg).toBeHidden();
    assert.equal(submitted.rows.length, 13);
    assert.equal(submitted.rows[0].nameAr, 'حساب 0');
    assert.equal(submitted.rows[0].accountType, 1);
    assert.equal(submitted.rows[0].allowPosting, true);
    assert.equal(submitted.rows[0].manualPostingPolicy, 1);
    assert.equal(submitted.rows[0].currencyPolicy, 1);
    assert.equal('issue' in submitted.rows[0], false);
    assert.equal('rowNumber' in submitted.rows[0], false);
    await open.click();
    await expect(action('submit')).toBeDisabled();
    await expect(grid).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    assert.deepEqual(errors, []);
    console.log('PASS', language, width, height, mode);
  } catch (e) {
    await photo('failure');
    console.error(language, width, errors);
    throw e;
  } finally {
    await context.close();
  }
}
try {
  for (const lang of ['ar', 'en']) {
    for (const [width, height, mode] of [
      [390, 844, 'dark'],
      [844, 390, 'light'],
      [1366, 720, 'dark'],
      [1440, 900, 'light'],
    ]) {
      await exercise(lang, width, height, mode);
    }
  }
} finally {
  await browser.close();
}
