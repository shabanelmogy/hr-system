import type { CostCenterQuery, CostCenterRequest } from '../../domain/models/cost-center';
import type { CostCenterRepository } from '../../domain/repositories/cost-center-repository';
import type { CostCenterRemoteDataSource } from '../remote/cost-center-remote-data-source';

export class DefaultCostCenterRepository implements CostCenterRepository {
  constructor(private readonly remote: CostCenterRemoteDataSource) {}

  getPage(query: CostCenterQuery) {
    return this.remote.getPage(query);
  }

  getLookup() {
    return this.remote.getLookup();
  }

  create(request: CostCenterRequest) {
    return this.remote.create(request);
  }

  bulkCreate(requests: readonly CostCenterRequest[]) {
    return this.remote.bulkCreate(requests);
  }

  update(id: number, request: CostCenterRequest) {
    return this.remote.update(id, request);
  }

  archive(id: number) {
    return this.remote.archive(id);
  }

  restore(id: number) {
    return this.remote.restore(id);
  }
}
