import { describe, expect, it } from 'vitest';
import { buildCoaImportTemplateRows, combineImportRowIssues } from './coa-import-dialog';

describe('buildCoaImportTemplateRows', () => {
  it('provides a usable Egypt starter hierarchy with import defaults', () => {
    const rows = buildCoaImportTemplateRows(2);

    expect(rows.length).toBeGreaterThan(5);
    expect(rows.find((row) => row.Code === '110101')).toMatchObject({
      ParentCode: '11',
      AccountType: 1,
      CurrencyPolicy: 1,
    });
    expect(rows.some((row) => row.ParentCode === '2')).toBe(true);
  });

  it('keeps the blank template free of starter account rows', () => {
    expect(buildCoaImportTemplateRows(1)).toEqual([]);
  });
});

describe('combineImportRowIssues', () => {
  it('keeps local validation and server diagnostics together for the same row', () => {
    expect(
      combineImportRowIssues('Code is required', [
        {
          rowNumber: 4,
          code: '1101',
          field: 'ParentCode',
          message: 'Parent account was not found.',
        },
      ]),
    ).toBe('Code is required | Parent account was not found.');
  });

  it('returns a server diagnostic when local validation is clear', () => {
    expect(
      combineImportRowIssues('', [
        {
          rowNumber: 2,
          code: '1',
          field: 'Code',
          message: 'Account code already exists: 1.',
        },
      ]),
    ).toBe('Account code already exists: 1.');
  });
});
