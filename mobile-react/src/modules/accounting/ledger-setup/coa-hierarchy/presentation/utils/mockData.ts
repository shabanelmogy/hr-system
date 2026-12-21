import { getNextMockSample } from '@/src/shared/utils/mockData';
import type { CurrencyLookup } from '@/src/modules/accounting/currencies';
import type { AccountLookup, AccountRequest } from '../../domain/models/coa-hierarchy';

const accountSamples = [
  { nameEn: 'Cash and Cash Equivalents', nameAr: 'النقدية وما في حكمها' },
  { nameEn: 'Trade Receivables', nameAr: 'الذمم التجارية المدينة' },
  { nameEn: 'Operating Revenue', nameAr: 'الإيرادات التشغيلية' },
] as const;

export interface AccountMockContext {
  proposal?: string | null;
  accounts: readonly AccountLookup[];
  currencies: readonly CurrencyLookup[];
  preferredParentAccountId?: number | null;
  excludedAccountId?: number | null;
  currentAllowPosting?: boolean;
  usedSampleIndexes?: Set<number>;
  random?: () => number;
}

/** Builds a valid local draft from authoritative lookup values only. */
export function createAccountMockDraft({ proposal, accounts, currencies, preferredParentAccountId = null, excludedAccountId = null, currentAllowPosting, usedSampleIndexes = new Set<number>(), random }: AccountMockContext): AccountRequest | null {
  const code = proposal?.trim();
  if (!code) return null;

  const sample = getNextMockSample(accountSamples, usedSampleIndexes, random);
  const parent = preferredParentAccountId
    ? accounts.find(candidate => candidate.id === preferredParentAccountId && candidate.id !== excludedAccountId && !candidate.allowPosting)
    : undefined;
  const currency = currencies.find(candidate => candidate.id > 0);
  const allowPosting = currentAllowPosting ?? true;
  return {
    code,
    nameAr: sample.nameAr,
    nameEn: sample.nameEn,
    accountType: parent?.accountType ?? 1,
    parentAccountId: parent?.id ?? 0,
    allowPosting,
    manualPostingPolicy: allowPosting ? 1 : 2,
    currencyPolicy: currency ? 3 : 1,
    specificCurrencyId: currency?.id ?? 0,
  };
}
