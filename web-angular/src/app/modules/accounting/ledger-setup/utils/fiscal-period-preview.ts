import type { FiscalPeriodFrequency } from '../types/ledger-setup';

export interface FiscalPeriodPreview {
  readonly sequence: number;
  readonly code: string;
  readonly startDate: string;
  readonly endDate: string;
}

const iso = (date: Date): string => date.toISOString().slice(0, 10);

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function addMonthsClamped(date: Date, months: number): Date {
  const targetMonth = date.getUTCMonth() + months;
  const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  // Date.UTC maps years 0–99 to 1900–1999. Preserve the calendar year explicitly.
  const result = new Date(date);
  result.setUTCFullYear(targetYear, normalizedMonth + 1, 0);
  result.setUTCDate(Math.min(date.getUTCDate(), result.getUTCDate()));
  return result;
}

export function endOfFiscalYear(startDate: string): string {
  const trimmed = startDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return '';
  const start = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(start.valueOf()) || iso(start) !== trimmed) return '';
  if (start.getUTCFullYear() < 1 || start.getUTCFullYear() >= 9999) return '';
  return iso(addDays(addMonthsClamped(start, 12), -1));
}

export function buildFiscalPeriodPreview(
  code: string,
  startDate: string,
  frequency: FiscalPeriodFrequency,
): readonly FiscalPeriodPreview[] {
  const trimmed = startDate.trim();
  const fiscalEnd = endOfFiscalYear(trimmed);
  if (!fiscalEnd) return [];

  const firstStart = new Date(`${trimmed}T00:00:00Z`);
  const monthsPerPeriod = frequency === 1 ? 1 : 3;
  const count = 12 / monthsPerPeriod;
  const normalizedCode = code.trim().toUpperCase() || 'FY';
  const periods: FiscalPeriodPreview[] = [];
  let periodStart = firstStart;

  for (let index = 0; index < count; index += 1) {
    const sequence = index + 1;
    const periodEnd =
      sequence === count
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
