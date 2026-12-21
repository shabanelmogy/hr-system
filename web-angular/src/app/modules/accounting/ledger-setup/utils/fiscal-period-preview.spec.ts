import { buildFiscalPeriodPreview, endOfFiscalYear } from './fiscal-period-preview';

describe('fiscal-period-preview', () => {
  it('uses the same representable calendar boundaries as DateOnly', () => {
    expect(endOfFiscalYear('0001-01-01')).toBe('0001-12-31');
    expect(endOfFiscalYear('9998-12-31')).toBe('9999-12-30');
    for (const date of ['0000-01-01', '9999-02-01', '2027-02-29', '2027-04-31']) {
      expect(buildFiscalPeriodPreview('FY', date, 1)).toEqual([]);
    }
  });

  it('computes exact 12-month end dates across calendar, mid-year, and leap-year starts', () => {
    expect(endOfFiscalYear('2027-01-01')).toBe('2027-12-31');
    expect(endOfFiscalYear('2027-04-01')).toBe('2028-03-31');
    expect(endOfFiscalYear('2024-02-29')).toBe('2025-02-27');
    expect(endOfFiscalYear('')).toBe('');
    expect(endOfFiscalYear('invalid')).toBe('');
  });

  it('builds 12 monthly preview periods covering the entire fiscal year', () => {
    const periods = buildFiscalPeriodPreview('fy2027', '2027-01-01', 1);
    expect(periods).toHaveLength(12);
    expect(periods[0]).toEqual({
      sequence: 1,
      code: 'FY2027-P01',
      startDate: '2027-01-01',
      endDate: '2027-01-31',
    });
    expect(periods[11]).toEqual({
      sequence: 12,
      code: 'FY2027-P12',
      startDate: '2027-12-01',
      endDate: '2027-12-31',
    });
  });

  it('builds 4 quarterly preview periods and returns empty array on invalid date', () => {
    const periods = buildFiscalPeriodPreview('', '2027-04-01', 2);
    expect(periods).toHaveLength(4);
    expect(periods[0]?.code).toBe('FY-P01');
    expect(periods[0]?.startDate).toBe('2027-04-01');
    expect(periods[3]?.endDate).toBe('2028-03-31');
    expect(buildFiscalPeriodPreview('FY', '', 1)).toEqual([]);
  });
});
