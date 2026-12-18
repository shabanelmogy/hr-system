import type { BranchRemoteDataSource } from '../remote/branch-remote-data-source';
import { DefaultBranchRepository } from './default-branch-repository';

function createRemoteMock(): jest.Mocked<BranchRemoteDataSource> {
  return {
    getPage: jest.fn(),
    getLookup: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
    close: jest.fn(),
    reopen: jest.fn(),
  };
}

describe('default branch repository', () => {
  it('delegates writes and lifecycle calls directly to the remote data source', async () => {
    const remote = createRemoteMock();
    const repository = new DefaultBranchRepository(remote);
    const request = { code: 'BR-1', nameEn: 'Cairo', nameAr: 'القاهرة' };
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
