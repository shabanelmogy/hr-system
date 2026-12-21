import type { TFunction } from 'i18next';
import { createFiscalYearSchema } from './fiscal-year-schema';

const t = ((key: string) => key) as TFunction;

describe('fiscal year form validation', () => {
  it('reports an impossible start even when the calculated end looks valid', () => {
    const result = createFiscalYearSchema(t).safeParse({
      code: 'FY-2027', nameAr: 'السنة المالية', nameEn: 'Fiscal Year',
      startDate: '2027-02-29', endDate: '2028-02-29', periodFrequency: 1,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(['startDate']);
  });

  it('mirrors the exact twelve-month rule', () => {
    const schema = createFiscalYearSchema(t);
    const values = { code: 'FY-2027', nameAr: 'السنة المالية 2027', nameEn: 'Fiscal Year 2027', startDate: '2027-01-01', endDate: '2027-12-31', periodFrequency: 1 as const };
    expect(schema.safeParse(values).success).toBe(true);
    const invalid = schema.safeParse({ ...values, endDate: '2027-12-30' });
    expect(invalid.success).toBe(false);
    if (!invalid.success) expect(invalid.error.issues[0]?.path).toEqual(['endDate']);
  });
});
