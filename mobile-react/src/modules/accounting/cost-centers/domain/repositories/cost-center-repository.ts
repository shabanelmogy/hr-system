import type {
  CostCenter,
  CostCenterBulkResponse,
  CostCenterLookup,
  CostCenterPage,
  CostCenterQuery,
  CostCenterRequest,
} from '../models/cost-center';

export interface CostCenterRepository {
  getPage(query: CostCenterQuery): Promise<CostCenterPage>;
  getLookup(): Promise<CostCenterLookup[]>;
  create(request: CostCenterRequest): Promise<CostCenter>;
  bulkCreate(requests: readonly CostCenterRequest[]): Promise<CostCenterBulkResponse>;
  update(id: number, request: CostCenterRequest): Promise<CostCenter>;
  archive(id: number): Promise<void>;
  restore(id: number): Promise<void>;
}
