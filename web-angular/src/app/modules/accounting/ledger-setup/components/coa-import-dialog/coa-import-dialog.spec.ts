import { describe, expect, it } from 'vitest';
import { combineImportRowIssues } from './coa-import-dialog';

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
