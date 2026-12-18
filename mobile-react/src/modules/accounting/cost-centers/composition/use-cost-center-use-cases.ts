import { useMemo } from 'react';

import { createCostCenterUseCases } from '../application/cost-center-use-cases';
import { costCenterRemoteDataSource } from '../data/remote/cost-center-remote-data-source';
import { DefaultCostCenterRepository } from '../data/repositories/default-cost-center-repository';

export function useCostCenterUseCases() {
  return useMemo(() => createCostCenterUseCases(new DefaultCostCenterRepository(costCenterRemoteDataSource)), []);
}
