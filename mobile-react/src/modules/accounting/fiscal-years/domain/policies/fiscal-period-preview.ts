import type { FiscalPeriodFrequency } from '../models/fiscal-year';

export interface FiscalPeriodPreview {
  sequence: number;
  code: string;
  startDate: string;
  endDate: string;
}

const iso = (date: Date) => date.toISOString().slice(0, 10);

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function addMonthsClamped(date: Date, months: number) {
  const targetMonth = date.getUTCMonth() + months;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  // Date.UTC maps years 0–99 to 1900–1999. Preserve the calendar year explicitly.
  const result = new Date(date);
  result.setUTCFullYear(targetYear, normalizedMonth + 1, 0);
  result.setUTCDate(Math.min(date.getUTCDate(), result.getUTCDate()));
  return result;
}

export function endOfFiscalYear(startDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return '';
  const start = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(start.valueOf()) || iso(start) !== startDate) return '';
  if (start.getUTCFullYear() < 1 || start.getUTCFullYear() >= 9999) return '';
  return iso(addDays(addMonthsClamped(start, 12), -1));
}

export function buildFiscalPeriodPreview(
  code: string,
  startDate: string,
  frequency: FiscalPeriodFrequency,
): FiscalPeriodPreview[] {
  const firstStart = new Date(`${startDate}T00:00:00Z`);
  const fiscalEnd = endOfFiscalYear(startDate);
  if (!startDate || !fiscalEnd || Number.isNaN(firstStart.valueOf())) return [];

  const monthsPerPeriod = frequency === 1 ? 1 : 3;
  const count = 12 / monthsPerPeriod;
  const normalizedCode = code.trim().toUpperCase() || 'FY';
  const periods: FiscalPeriodPreview[] = [];
  let periodStart = firstStart;

  for (let index = 0; index < count; index += 1) {
    const sequence = index + 1;
    const periodEnd = sequence === count
      ? new Date(`${fiscalEnd}T00:00:00Z`)
      : addDays(addMonthsClamped(periodStart, monthsPerPeriod), -1);
    periods.push({
      sequence,
      code: `${normalizedCode}-P${String(sequence).padStart(2, '0')}`,
      startDate: iso(periodStart),
      endDate: iso(periodEnd),
    });
    periodStart = addDays(periodEnd, 1);
  }

  return periods;
}
