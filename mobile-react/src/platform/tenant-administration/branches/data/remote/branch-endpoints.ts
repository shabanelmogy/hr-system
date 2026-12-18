export const branchEndpoints = {
  base: 'branches',
  bulk: 'branches/bulk',
  lookup: 'branches/lookup',
  byId: (id: number) => `branches/${id}`,
  restore: (id: number) => `branches/${id}/restore`,
  close: (id: number) => `branches/${id}/close`,
  reopen: (id: number) => `branches/${id}/reopen`,
} as const;
