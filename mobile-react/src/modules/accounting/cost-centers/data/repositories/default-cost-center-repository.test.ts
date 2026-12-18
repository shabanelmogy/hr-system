import type { CostCenterRemoteDataSource } from '../remote/cost-center-remote-data-source';
import { DefaultCostCenterRepository } from './default-cost-center-repository';

function createRemoteMock(): jest.Mocked<CostCenterRemoteDataSource> {
  return {
    getPage: jest.fn(),
    getLookup: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
  };
}

describe('default cost center repository', () => {
  it('delegates writes and lifecycle calls directly to the remote data source', async () => {
    const remote = createRemoteMock();
    const repository = new DefaultCostCenterRepository(remote);
    const request = { code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' };
    remote.create.mockResolvedValue({ id: 1 } as never);
    remote.bulkCreate.mockResolvedValue({ createdCount: 1 });
    remote.archive.mockResolvedValue(undefined);
    remote.restore.mockResolvedValue(undefined);

    await repository.create(request);
    await repository.bulkCreate([request]);
    await repository.archive(1);
    await repository.restore(1);

    expect(remote.create).toHaveBeenCalledWith(request);
    expect(remote.bulkCreate).toHaveBeenCalledWith([request]);
    expect(remote.archive).toHaveBeenCalledWith(1);
    expect(remote.restore).toHaveBeenCalledWith(1);
  });
});
