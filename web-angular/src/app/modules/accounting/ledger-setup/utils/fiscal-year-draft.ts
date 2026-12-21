import type { FiscalYearMutation } from '../types/ledger-setup';
import { endOfFiscalYear } from './fiscal-period-preview';

export function fiscalIdentityError(field: 'code' | 'nameEn' | 'nameAr', value: string) {
  const text = value.trim();
  if (!text) return 'required';
  if (field === 'code') return /^[A-Za-z0-9][A-Za-z0-9._/-]{1,19}$/.test(text) ? null : 'code';
  if (text.length > 100) return 'maxLength';
  return /\p{Cc}/u.test(text) ? 'invalidText' : null;
}

export function sampleFiscalYear(year: number): FiscalYearMutation {
  const startDate = `${year}-01-01`;
  return {
    code: `FY-${year}`,
    nameEn: `Fiscal Year ${year}`,
    nameAr: `السنة المالية ${year}`,
    startDate,
    endDate: endOfFiscalYear(startDate),
    periodFrequency: year % 2 === 0 ? 1 : 2,
  };
}
