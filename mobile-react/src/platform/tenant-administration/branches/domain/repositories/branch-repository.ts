import type {
  Branch,
  BranchBulkResponse,
  BranchLookup,
  BranchPage,
  BranchQuery,
  BranchRequest,
} from '../models/branch';

export interface BranchRepository {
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
