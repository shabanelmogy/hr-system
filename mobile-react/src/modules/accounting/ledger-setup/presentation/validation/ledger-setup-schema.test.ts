import { createLedgerSetupSchema, postingAccountsFor } from './ledger-setup-schema';

describe('Ledger Setup account validation', () => {
  const schema = createLedgerSetupSchema([
    { name: 'currencyPolicy', labelKey: 'currencyPolicy', type: 'select', required: true },
    { name: 'specificCurrencyId', labelKey: 'specificCurrencyId', type: 'select' },
    { name: 'priority', labelKey: 'priority', type: 'number', required: true },
  ], 'Required');

  it('requires a currency only for the specific policy and accepts priority zero', () => {
    expect(schema.safeParse({ currencyPolicy: 3, specificCurrencyId: '', priority: '0' }).success).toBe(false);
    expect(schema.safeParse({ currencyPolicy: 3, specificCurrencyId: 8, priority: '0' }).success).toBe(true);
    expect(schema.safeParse({ currencyPolicy: 1, specificCurrencyId: '', priority: '0' }).success).toBe(true);
  });
});

describe('Account determination posting targets', () => {
  const accounts = [
    { id: 1, allowPosting: false },
    { id: 2, allowPosting: true },
    { id: 3, allowPosting: true, isDeleted: true },
    { id: 4 },
  ];

  it.each(['accountMappings', 'postingProfiles'] as const)('restricts %s choices and rejects stale selections', (entity) => {
    const eligible = postingAccountsFor(entity, accounts);
    expect(eligible).toEqual([{ id: 2, allowPosting: true }]);
    const schema = createLedgerSetupSchema(
      [{ name: 'accountId', labelKey: 'accountId', type: 'select', required: true }],
      'Required',
      { accounts: eligible ?? [], message: 'Choose a posting account' },
    );
    expect(schema.safeParse({ accountId: '2' }).success).toBe(true);
    for (const accountId of [1, 3, 4, 999]) {
      const result = schema.safeParse({ accountId });
      expect(result.error?.issues[0]?.path).toEqual(['accountId']);
    }
    expect(postingAccountsFor(entity, undefined)).toEqual([]);
  });

  it('preserves summary accounts for parent selection and never mutates cached lookups', () => {
    expect(postingAccountsFor('accounts', accounts)).toBeUndefined();
    expect(accounts).toHaveLength(4);
  });
});
