import type { CostCenterQuery } from '../../domain/models/cost-center';

export const costCenterKeys = {
  all: ['accounting-cost-centers'] as const,
  list: (query: CostCenterQuery) => [...costCenterKeys.all, 'list', query] as const,
  lookup: () => [...costCenterKeys.all, 'lookup'] as const,
};
