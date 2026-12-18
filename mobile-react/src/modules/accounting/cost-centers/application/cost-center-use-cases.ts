import type {
  CostCenter,
  CostCenterBulkResponse,
  CostCenterLookup,
  CostCenterPage,
  CostCenterQuery,
  CostCenterRequest,
} from '../domain/models/cost-center';
import {
  normalizeCostCenterRequest,
  normalizeCostCenterRequests,
} from '../domain/policies/cost-center-request-policy';
import type { CostCenterRepository } from '../domain/repositories/cost-center-repository';

export interface SaveCostCenterInput {
  id: number | null;
  request: CostCenterRequest;
}

export interface CostCenterUseCases {
  getPage(query: CostCenterQuery): Promise<CostCenterPage>;
  getLookup(): Promise<CostCenterLookup[]>;
  save(input: SaveCostCenterInput): Promise<CostCenter>;
  bulkCreate(requests: readonly CostCenterRequest[]): Promise<CostCenterBulkResponse>;
  archive(id: number): Promise<void>;
  restore(id: number): Promise<void>;
}

export function createCostCenterUseCases(repository: CostCenterRepository): CostCenterUseCases {
  return {
    getPage: (query) => repository.getPage(query),
    getLookup: () => repository.getLookup(),
    save: ({ id, request }) => {
      const normalized = normalizeCostCenterRequest(request);
      return id === null ? repository.create(normalized) : repository.update(id, normalized);
    },
    bulkCreate: (requests) => repository.bulkCreate(normalizeCostCenterRequests(requests)),
    archive: (id) => repository.archive(id),
    restore: (id) => repository.restore(id),
  };
}
