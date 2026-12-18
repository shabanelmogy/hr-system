import type {
  Branch,
  BranchBulkResponse,
  BranchLookup,
  BranchPage,
  BranchQuery,
  BranchRequest,
} from '../domain/models/branch';
import { normalizeBranchRequest, normalizeBranchRequests } from '../domain/policies/branch-request-policy';
import type { BranchRepository } from '../domain/repositories/branch-repository';

export interface SaveBranchInput {
  id: number | null;
  request: BranchRequest;
}

export interface BranchUseCases {
  getPage(query: BranchQuery): Promise<BranchPage>;
  getLookup(): Promise<BranchLookup[]>;
  save(input: SaveBranchInput): Promise<Branch>;
  bulkCreate(requests: readonly BranchRequest[]): Promise<BranchBulkResponse>;
  archive(id: number): Promise<void>;
  restore(id: number): Promise<void>;
  close(id: number, closedOn: string): Promise<Branch>;
  reopen(id: number): Promise<Branch>;
}

export function createBranchUseCases(repository: BranchRepository): BranchUseCases {
  return {
    getPage: (query) => repository.getPage(query),
    getLookup: () => repository.getLookup(),
    save: ({ id, request }) => {
      const normalized = normalizeBranchRequest(request);
      return id === null ? repository.create(normalized) : repository.update(id, normalized);
    },
    bulkCreate: (requests) => repository.bulkCreate(normalizeBranchRequests(requests)),
    archive: (id) => repository.archive(id),
    restore: (id) => repository.restore(id),
    close: (id, closedOn) => repository.close(id, closedOn),
    reopen: (id) => repository.reopen(id),
  };
}
