import { apiService } from '@/src/core/api';

import type {
  Branch,
  BranchBulkResponse,
  BranchLookup,
  BranchPage,
  BranchQuery,
  BranchRequest,
} from '../../domain/models/branch';
import { branchEndpoints } from './branch-endpoints';
import {
  branchBulkResponseSchema,
  branchLookupSchema,
  branchPageSchema,
  branchSchema,
} from './branch-schemas';

export interface BranchRemoteDataSource {
  getPage(query: BranchQuery): Promise<BranchPage>;
  getLookup(): Promise<BranchLookup[]>;
  create(request: BranchRequest): Promise<Branch>;
  bulkCreate(requests: readonly BranchRequest[]): Promise<BranchBulkResponse>;
  update(id: number, request: BranchRequest): Promise<Branch>;
  archive(id: number): Promise<void>;
  restore(id: number): Promise<void>;
  close(id: number, closedOn: string): Promise<Branch>;
  reopen(id: number): Promise<Branch>;
}

export function toBranchQuery(query: BranchQuery): string {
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
  return parameters.toString();
}

export const branchRemoteDataSource: BranchRemoteDataSource = {
  async getPage(query) {
    return branchPageSchema.parse(
      await apiService.get<unknown>(`${branchEndpoints.base}?${toBranchQuery(query)}`),
    );
  },
  async getLookup() {
    return branchLookupSchema.parse(
      await apiService.get<unknown>(branchEndpoints.lookup),
    );
  },
  async create(request) {
    return branchSchema.parse(
      await apiService.post<unknown, BranchRequest>(branchEndpoints.base, request),
    );
  },
  async bulkCreate(requests) {
    return branchBulkResponseSchema.parse(
      await apiService.post<unknown, { items: readonly BranchRequest[] }>(branchEndpoints.bulk, { items: requests }),
    );
  },
  async update(id, request) {
    return branchSchema.parse(
      await apiService.put<unknown, BranchRequest>(branchEndpoints.byId(id), request),
    );
  },
  async archive(id) {
    await apiService.delete<unknown>(branchEndpoints.byId(id));
  },
  async restore(id) {
    await apiService.post<unknown, undefined>(branchEndpoints.restore(id), undefined);
  },
  async close(id, closedOn) {
    return branchSchema.parse(
      await apiService.post<unknown, { closedOn: string }>(branchEndpoints.close(id), { closedOn }),
    );
  },
  async reopen(id) {
    return branchSchema.parse(
      await apiService.post<unknown, undefined>(branchEndpoints.reopen(id), undefined),
    );
  },
};
