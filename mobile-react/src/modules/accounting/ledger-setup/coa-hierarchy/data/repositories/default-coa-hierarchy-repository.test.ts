import type { CoaHierarchyRemoteDataSource } from '../remote/coa-hierarchy-remote-data-source';
import { DefaultCoaHierarchyRepository } from './default-coa-hierarchy-repository';

function remoteMock(): jest.Mocked<CoaHierarchyRemoteDataSource> {
  return {
    getAccountPage: jest.fn(), getAccountTree: jest.fn(), getAccount: jest.fn(), getAccountLookup: jest.fn(), getAccountCodeProposal: jest.fn(), applyCoaTemplate: jest.fn(),
    createAccount: jest.fn(), updateAccount: jest.fn(), archiveAccount: jest.fn(), restoreAccount: jest.fn(), getHierarchyLevels: jest.fn(),
    createHierarchyLevel: jest.fn(), updateHierarchyLevel: jest.fn(), archiveHierarchyLevel: jest.fn(), restoreHierarchyLevel: jest.fn(),
  };
}

describe('DefaultCoaHierarchyRepository', () => {
  it('flattens the nested server tree and preserves explicit parent identity', async () => {
    const remote = remoteMock();
    remote.getAccountTree.mockResolvedValue([{ id: 1, code: '1', nameAr: 'الأصول', nameEn: 'Assets', accountType: 1, allowPosting: false, children: [{ id: 7, code: '1101', nameAr: 'النقدية', nameEn: 'Cash', accountType: 1, allowPosting: true, children: [] }] }]);
    const result = await new DefaultCoaHierarchyRepository(remote).getAccountTree();
    expect(result).toEqual([
      { id: 1, code: '1', nameAr: 'الأصول', nameEn: 'Assets', accountType: 1, allowPosting: false, parentAccountId: null },
      { id: 7, code: '1101', nameAr: 'النقدية', nameEn: 'Cash', accountType: 1, allowPosting: true, parentAccountId: 1 },
    ]);
  });
});
