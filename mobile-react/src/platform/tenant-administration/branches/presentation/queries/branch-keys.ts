import type { BranchQuery } from '../../domain/models/branch';

export const branchKeys = {
  all: ['platform-branches'] as const,
  list: (query: BranchQuery) => [...branchKeys.all, 'list', query] as const,
  lookup: () => [...branchKeys.all, 'lookup'] as const,
};
