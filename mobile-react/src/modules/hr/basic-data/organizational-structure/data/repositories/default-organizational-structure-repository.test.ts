import type { OrganizationalStructureRemoteDataSource } from '../remote/organizational-structure-remote-data-source';
import { DefaultOrganizationalStructureRepository } from './default-organizational-structure-repository';

function createRemoteMock(): jest.Mocked<OrganizationalStructureRemoteDataSource> {
  return {
    getPage: jest.fn(),
    getLookup: jest.fn(),
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
    approveJobDescription: jest.fn(),
    rejectJobDescription: jest.fn(),
  };
}

describe('default organizational structure repository', () => {
  it('keeps writes online-authoritative by delegating directly to the remote source', async () => {
    const remote = createRemoteMock();
    const repository = new DefaultOrganizationalStructureRepository(remote);
    const request = { code: 'DEP-1', nameEn: 'Finance', nameAr: 'المالية' };
    remote.create.mockResolvedValue({ id: 1 } as never);
    remote.bulkCreate.mockResolvedValue({ createdCount: 1 });
    remote.archive.mockResolvedValue(undefined);

    await repository.create('departments', request);
    await repository.bulkCreate('departments', [request]);
    await repository.archive('departments', 1);

    expect(remote.create).toHaveBeenCalledWith('departments', request);
    expect(remote.bulkCreate).toHaveBeenCalledWith('departments', [request]);
    expect(remote.archive).toHaveBeenCalledWith('departments', 1);
  });
});
