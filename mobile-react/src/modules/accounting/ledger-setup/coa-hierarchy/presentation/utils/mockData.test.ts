import type { AccountLookup } from '../../domain/models/coa-hierarchy';
import { createAccountMockDraft } from './mockData';

const parent: AccountLookup = { id: 7, code: '1', nameAr: 'الأصول', nameEn: 'Assets', accountType: 1, allowPosting: false };

describe('accounting ledger setup mock drafts', () => {
  it('preserves the server proposal and never synthesizes a code', () => {
    const draft = createAccountMockDraft({ proposal: '11', accounts: [parent], currencies: [{ id: 9, currencyCode: 'EGP', nameAr: 'جنيه', nameEn: 'Pound', symbol: 'EGP' }], preferredParentAccountId: 7, random: () => 0 });
    expect(draft).toMatchObject({ code: '11', accountType: 1, parentAccountId: 7, allowPosting: true, currencyPolicy: 3, specificCurrencyId: 9 });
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

});
