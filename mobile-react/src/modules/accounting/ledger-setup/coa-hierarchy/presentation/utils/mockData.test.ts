import type { AccountHierarchyLevel, AccountLookup } from '../../domain/models/coa-hierarchy';
import { createAccountMockDraft, createHierarchyLevelMockDraft } from './mockData';

const level = (overrides: Partial<AccountHierarchyLevel> = {}): AccountHierarchyLevel => ({
  id: 4, levelNumber: 1, nameAr: 'مجموعة', nameEn: 'Group', canPost: false, isDeleted: false, rowVersion: 'AQ==', ...overrides,
});

const parent: AccountLookup = { id: 7, code: '1', nameAr: 'الأصول', nameEn: 'Assets', accountType: 1, allowPosting: false };

describe('accounting ledger setup mock drafts', () => {
  it('preserves the server proposal and never synthesizes a code', () => {
    const draft = createAccountMockDraft({ proposal: '11', accounts: [parent], currencies: [{ id: 9, currencyCode: 'EGP', nameAr: 'جنيه', nameEn: 'Pound', symbol: 'EGP' }], preferredParentAccountId: 7, random: () => 0 });
    expect(draft).toMatchObject({ code: '11', accountType: 1, accountHierarchyLevelId: null, parentAccountId: 7, allowPosting: true, currencyPolicy: 3, specificCurrencyId: 9 });
    expect(createAccountMockDraft({ proposal: null, accounts: [], currencies: [] })).toBeNull();
  });

  it('uses only non-posting parents and real currencies', () => {
    const draft = createAccountMockDraft({ proposal: '2', accounts: [{ ...parent, id: 8, allowPosting: true }, parent], currencies: [], preferredParentAccountId: 7 });
    expect(draft).toMatchObject({ parentAccountId: 7, currencyPolicy: 1, specificCurrencyId: 0 });
  });

  it('does not invent a parent or select the edited account as its own parent', () => {
    const draft = createAccountMockDraft({ proposal: '21', accounts: [parent], currencies: [], preferredParentAccountId: 7, excludedAccountId: 7 });
    expect(draft?.parentAccountId).toBe(0);
  });

  it('chooses the next unused positive level number and bilingual values', () => {
    const draft = createHierarchyLevelMockDraft({ levels: [level({ levelNumber: 1 }), level({ id: 5, levelNumber: 2, isDeleted: true }), level({ id: 6, levelNumber: 4 })], random: () => 0 });
    expect(draft).toEqual({ levelNumber: 3, nameEn: 'Statement Group', nameAr: 'مجموعة القوائم', canPost: false });
  });

  it('starts with level one when the company has no hierarchy levels', () => {
    expect(createHierarchyLevelMockDraft({ levels: [], random: () => 0 }).levelNumber).toBe(1);
  });
});
