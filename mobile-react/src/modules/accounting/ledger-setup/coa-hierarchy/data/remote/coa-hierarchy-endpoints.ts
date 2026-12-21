export const coaHierarchyEndpoints = {
  accounts: 'accounts',
  account: (id: number) => `accounts/${id}`,
  accountTree: 'accounts/tree',
  accountLookup: 'accounts/lookup',
  accountCodeProposal: 'accounts/code-proposal',
  applyCoaTemplate: 'accounts/onboarding/apply-template',
  accountRestore: (id: number) => `accounts/${id}/restore`,
} as const;
