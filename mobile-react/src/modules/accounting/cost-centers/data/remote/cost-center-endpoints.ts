export const costCenterEndpoints = {
  base: 'cost-centers',
  bulk: 'cost-centers/bulk',
  lookup: 'cost-centers/lookup',
  byId: (id: number) => `cost-centers/${id}`,
  restore: (id: number) => `cost-centers/${id}/restore`,
} as const;
