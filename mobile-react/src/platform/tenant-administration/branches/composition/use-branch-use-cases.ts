import { useMemo } from 'react';

import { createBranchUseCases } from '../application/branch-use-cases';
import { branchRemoteDataSource } from '../data/remote/branch-remote-data-source';
import { DefaultBranchRepository } from '../data/repositories/default-branch-repository';

export function useBranchUseCases() {
  return useMemo(() => createBranchUseCases(new DefaultBranchRepository(branchRemoteDataSource)), []);
}
