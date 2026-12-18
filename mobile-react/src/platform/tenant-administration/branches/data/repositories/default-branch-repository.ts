import type {
  BranchQuery,
  BranchRequest,
} from '../../domain/models/branch';
import type { BranchRepository } from '../../domain/repositories/branch-repository';
import type { BranchRemoteDataSource } from '../remote/branch-remote-data-source';

export class DefaultBranchRepository implements BranchRepository {
  constructor(private readonly remote: BranchRemoteDataSource) {}

  getPage(query: BranchQuery) {
    return this.remote.getPage(query);
  }

  getLookup() {
    return this.remote.getLookup();
  }

  create(request: BranchRequest) {
    return this.remote.create(request);
  }

  bulkCreate(requests: readonly BranchRequest[]) {
    return this.remote.bulkCreate(requests);
  }

  update(id: number, request: BranchRequest) {
    return this.remote.update(id, request);
  }

  archive(id: number) {
    return this.remote.archive(id);
  }

  restore(id: number) {
    return this.remote.restore(id);
  }

  close(id: number, closedOn: string) {
    return this.remote.close(id, closedOn);
  }

  reopen(id: number) {
    return this.remote.reopen(id);
  }
}
