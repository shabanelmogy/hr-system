import { apiService } from '@/src/core/api';

import { costCenterRemoteDataSource } from './cost-center-remote-data-source';

jest.mock('@/src/core/api', () => {
  const actual = jest.requireActual('@/src/core/api');
  return {
    ...actual,
    apiService: {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    },
  };
});

const mockedApiService = jest.mocked(apiService);

describe('costCenterRemoteDataSource', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls Accounting cost center endpoints with validated payloads', async () => {
    const costCenter = {
      id: 7,
      code: 'CC-HQ',
      nameEn: 'Headquarters',
      nameAr: 'الإدارة العامة',
      isDeleted: false,
      createdOn: '2026-01-01T00:00:00Z',
      updatedOn: null,
      descriptionEn: 'Central corporate cost center',
      descriptionAr: 'مركز التكلفة الرئيسي',
      parentCostCenterId: null,
      parentNameEn: null,
      parentNameAr: null,
      managerId: null,
    };

    mockedApiService.get.mockResolvedValueOnce({
      items: [costCenter],
      metaData: {
        currentPage: 1,
        totalPages: 1,
        pageSize: 5,
        pageNumber: 1,
        totalCount: 1,
        hasPrev: false,
        hasNext: false,
      },
    });
    mockedApiService.get.mockResolvedValueOnce([
      { id: 7, code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' },
    ]);
    mockedApiService.post.mockResolvedValueOnce(costCenter);
    mockedApiService.post.mockResolvedValueOnce({ createdCount: 1 });
    mockedApiService.put.mockResolvedValueOnce(costCenter);
    mockedApiService.delete.mockResolvedValueOnce(undefined);
    mockedApiService.post.mockResolvedValueOnce(undefined);

    const page = await costCenterRemoteDataSource.getPage({
      pageNumber: 1,
      pageSize: 5,
      search: 'HQ',
      searchField: 'code',
      searchOperator: 'contains',
      status: 'active',
      sortBy: 'nameEn',
      sortDirection: 'asc',
    });
    expect(page.items).toHaveLength(1);
    expect(mockedApiService.get).toHaveBeenCalledWith(
      expect.stringContaining('cost-centers?pageNumber=1&pageSize=5'),
    );

    const lookup = await costCenterRemoteDataSource.getLookup();
    expect(lookup).toEqual([{ id: 7, code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' }]);
    expect(mockedApiService.get).toHaveBeenCalledWith('cost-centers/lookup');

    await costCenterRemoteDataSource.create({ code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' });
    await costCenterRemoteDataSource.bulkCreate([{ code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' }]);
    await costCenterRemoteDataSource.update(7, { code: 'CC-HQ', nameEn: 'Headquarters', nameAr: 'الإدارة العامة' });
    await costCenterRemoteDataSource.archive(7);
    await costCenterRemoteDataSource.restore(7);

    expect(mockedApiService.post).toHaveBeenCalledWith('cost-centers', expect.objectContaining({ code: 'CC-HQ' }));
    expect(mockedApiService.post).toHaveBeenCalledWith('cost-centers/bulk', { items: [expect.objectContaining({ code: 'CC-HQ' })] });
    expect(mockedApiService.put).toHaveBeenCalledWith('cost-centers/7', expect.objectContaining({ code: 'CC-HQ' }));
    expect(mockedApiService.delete).toHaveBeenCalledWith('cost-centers/7');
    expect(mockedApiService.post).toHaveBeenCalledWith('cost-centers/7/restore', undefined);
  });
});
