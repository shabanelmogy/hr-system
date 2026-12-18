import { apiService } from '@/src/core/api';

import type {
  CostCenter,
  CostCenterBulkResponse,
  CostCenterLookup,
  CostCenterPage,
  CostCenterQuery,
  CostCenterRequest,
} from '../../domain/models/cost-center';
import { costCenterEndpoints } from './cost-center-endpoints';
import {
  costCenterBulkResponseSchema,
  costCenterLookupSchema,
  costCenterPageSchema,
  costCenterSchema,
} from './cost-center-schemas';

export interface CostCenterRemoteDataSource {
  getPage(query: CostCenterQuery): Promise<CostCenterPage>;
  getLookup(): Promise<CostCenterLookup[]>;
  create(request: CostCenterRequest): Promise<CostCenter>;
  bulkCreate(requests: readonly CostCenterRequest[]): Promise<CostCenterBulkResponse>;
  update(id: number, request: CostCenterRequest): Promise<CostCenter>;
  archive(id: number): Promise<void>;
  restore(id: number): Promise<void>;
}

export function toCostCenterQuery(query: CostCenterQuery): string {
  const parameters = new URLSearchParams({
    pageNumber: String(query.pageNumber),
    pageSize: String(query.pageSize),
    status: query.status,
    searchField: query.searchField,
    searchOperator: query.searchOperator,
    sortBy: query.sortBy,
    sortDirection: query.sortDirection,
  });
  if (query.search.trim()) parameters.set('search', query.search.trim());
  if (query.parentId) parameters.set('parentId', String(query.parentId));
  return parameters.toString();
}

export const costCenterRemoteDataSource: CostCenterRemoteDataSource = {
  async getPage(query) {
    return costCenterPageSchema.parse(
      await apiService.get<unknown>(`${costCenterEndpoints.base}?${toCostCenterQuery(query)}`),
    );
  },
  async getLookup() {
    return costCenterLookupSchema.parse(
      await apiService.get<unknown>(costCenterEndpoints.lookup),
    );
  },
  async create(request) {
    return costCenterSchema.parse(
      await apiService.post<unknown, CostCenterRequest>(costCenterEndpoints.base, request),
    );
  },
  async bulkCreate(requests) {
    return costCenterBulkResponseSchema.parse(
      await apiService.post<unknown, { items: readonly CostCenterRequest[] }>(costCenterEndpoints.bulk, { items: requests }),
    );
  },
  async update(id, request) {
    return costCenterSchema.parse(
      await apiService.put<unknown, CostCenterRequest>(costCenterEndpoints.byId(id), request),
    );
  },
  async archive(id) {
    await apiService.delete<unknown>(costCenterEndpoints.byId(id));
  },
  async restore(id) {
    await apiService.post<unknown, undefined>(costCenterEndpoints.restore(id), undefined);
  },
};
