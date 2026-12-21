import type {
  ReferenceId,
  ReferenceOption,
  ReferenceSelection,
  ReferenceSource,
} from '../../../../shared/ui/public-api';
import {
  standardAccountPurposes,
  type AccountLookup,
  type BookItem,
  type StandardAccountPurpose,
} from '../types/ledger-setup';
import type { LedgerSetupSliceCopy } from '../types/ledger-setup-copy';

export const customPurposeToken = '__CUSTOM__';

export function isStandardPurpose(value: string): value is StandardAccountPurpose {
  return (standardAccountPurposes as readonly string[]).includes(value);
}

export function purposeDisplayLabel(code: string, copy: LedgerSetupSliceCopy): string {
  const normalized = code.trim().toUpperCase();
  return isStandardPurpose(normalized)
    ? copy.accountDetermination.purposes[normalized]
    : normalized;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function bookDisplayLabel(book: BookItem, isArabic: boolean): string {
  return `${book.code} — ${isArabic ? book.nameAr : book.nameEn}`;
}

export function accountDisplayLabel(account: AccountLookup, isArabic: boolean): string {
  return `${account.code} — ${isArabic ? account.nameAr : account.nameEn}`;
}

export function buildBookReferenceSource(
  books: readonly BookItem[],
  search: string,
  isArabic: boolean,
  scopeKey: string,
): ReferenceSource {
  const term = search.trim().toLowerCase();
  const options: ReferenceOption[] = books
    .filter((book) => !book.isDeleted)
    .filter(
      (book) =>
        !term ||
        book.code.toLowerCase().includes(term) ||
        book.nameEn.toLowerCase().includes(term) ||
        book.nameAr.toLowerCase().includes(term),
    )
    .map((book) => ({
      value: book.id,
      label: bookDisplayLabel(book, isArabic),
    }));
  const query = { scopeKey, search };
  return { kind: 'ready', query, result: { query, hasMore: false, options } };
}

export function buildBookSelection(
  books: readonly BookItem[],
  value: ReferenceId | null,
  isArabic: boolean,
  scopeKey: string,
): ReferenceSelection | null {
  if (typeof value !== 'number') return null;
  const book = books.find((item) => item.id === value);
  if (!book) return null;
  return {
    scopeKey,
    value,
    kind: 'ready',
    option: { value: book.id, label: bookDisplayLabel(book, isArabic) },
  };
}

export function buildPostingAccountReferenceSource(
  accounts: readonly AccountLookup[],
  search: string,
  isArabic: boolean,
  scopeKey: string,
): ReferenceSource {
  const term = search.trim().toLowerCase();
  const options: ReferenceOption[] = accounts
    .filter((account) => account.allowPosting)
    .filter(
      (account) =>
        !term ||
        account.code.toLowerCase().includes(term) ||
        account.nameEn.toLowerCase().includes(term) ||
        account.nameAr.toLowerCase().includes(term),
    )
    .map((account) => ({
      value: account.id,
      label: accountDisplayLabel(account, isArabic),
    }));
  const query = { scopeKey, search };
  return { kind: 'ready', query, result: { query, hasMore: false, options } };
}

export function postingAccountErrors(
  accounts: readonly AccountLookup[],
  value: ReferenceId | null,
  required: string,
  notPostable: string,
) {
  if (typeof value !== 'number') return [{ kind: 'required', message: required }];
  return accounts.some((account) => account.id === value && account.allowPosting)
    ? []
    : [{ kind: 'notPostable', message: notPostable }];
}

export function buildAccountSelection(
  accounts: readonly AccountLookup[],
  value: ReferenceId | null,
  isArabic: boolean,
  scopeKey: string,
): ReferenceSelection | null {
  if (typeof value !== 'number') return null;
  const account = accounts.find((item) => item.id === value);
  if (!account) return null;
  return {
    scopeKey,
    value,
    kind: 'ready',
    option: { value: account.id, label: accountDisplayLabel(account, isArabic) },
  };
}

export function buildPurposeOptions(copy: LedgerSetupSliceCopy): readonly {
  readonly value: string;
  readonly label: string;
}[] {
  const ad = copy.accountDetermination;
  return [
    ...standardAccountPurposes.map((code) => ({
      value: code,
      label: `${ad.purposes[code]} (${code})`,
    })),
    { value: customPurposeToken, label: ad.customPurposeOption },
  ];
}
