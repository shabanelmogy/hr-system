import { fiscalIdentityError, sampleFiscalYear } from './fiscal-year-draft';
import { buildFiscalPeriodPreview } from './fiscal-period-preview';

describe('fiscal year draft', () => {
  it('validates identity before leaving the first step', () => {
    expect(fiscalIdentityError('code', ' FY/27.1_a-b ')).toBeNull();
    for (const code of ['!', 'A', '.FY', 'A'.repeat(21)]) {
      expect(fiscalIdentityError('code', code)).toBe('code');
    }
    expect(fiscalIdentityError('nameAr', '  ')).toBe('required');
    expect(fiscalIdentityError('nameEn', 'Fiscal\nYear')).toBe('invalidText');
    expect(fiscalIdentityError('nameEn', 'A'.repeat(101))).toBe('maxLength');
  });

  it('generates bilingual drafts without identity or company data', () => {
    for (const year of [2027, 2028]) {
      const draft = sampleFiscalYear(year);
      expect(draft).toEqual({
        code: `FY-${year}`,
        nameAr: `السنة المالية ${year}`,
        nameEn: `Fiscal Year ${year}`,
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
        periodFrequency: year === 2027 ? 2 : 1,
      });
      expect(
        buildFiscalPeriodPreview(draft.code, draft.startDate, draft.periodFrequency),
      ).toHaveLength(year === 2027 ? 4 : 12);
    }
  });
});
