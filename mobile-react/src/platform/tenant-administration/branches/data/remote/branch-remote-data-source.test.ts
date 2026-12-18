import { apiService } from '@/src/core/api';

import { branchRemoteDataSource } from './branch-remote-data-source';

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

describe('branchRemoteDataSource', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls Platform branches endpoints with validated payloads', async () => {
    const branch = {
      id: 5,
      code: 'BR-CAI',
      nameEn: 'Cairo HQ',
      nameAr: 'المقر الرئيسي',
      isDeleted: false,
      createdOn: '2026-01-01T00:00:00Z',
      updatedOn: null,
      timeZoneId: 'Africa/Cairo',
      openedOn: '2026-01-01',
      closedOn: null,
      email: 'cairo@example.com',
      phone: '+202000',
      isHeadquarters: true,
      isOperationallyActive: true,
    };

    mockedApiService.get.mockResolvedValueOnce({
      items: [branch],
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
    mockedApiService.get.mockResolvedValueOnce([{ id: 5, code: 'BR-CAI', nameEn: 'Cairo HQ', nameAr: 'المقر الرئيسي' }]);
    mockedApiService.post.mockResolvedValueOnce(branch);
    mockedApiService.post.mockResolvedValueOnce({ createdCount: 1 });
    mockedApiService.put.mockResolvedValueOnce(branch);
    mockedApiService.delete.mockResolvedValueOnce(undefined);
    mockedApiService.post.mockResolvedValueOnce(undefined);

    const page = await branchRemoteDataSource.getPage({
      pageNumber: 1,
      pageSize: 5,
      search: 'CAI',
      searchField: 'code',
      searchOperator: 'contains',
      status: 'active',
      sortBy: 'nameEn',
      sortDirection: 'asc',
    });
    expect(page.items).toHaveLength(1);
    expect(mockedApiService.get).toHaveBeenCalledWith(
      expect.stringContaining('branches?pageNumber=1&pageSize=5'),
    );

    const lookup = await branchRemoteDataSource.getLookup();
    expect(lookup).toEqual([{ id: 5, code: 'BR-CAI', nameEn: 'Cairo HQ', nameAr: 'المقر الرئيسي' }]);
    expect(mockedApiService.get).toHaveBeenCalledWith('branches/lookup');

    await branchRemoteDataSource.create({ code: 'BR-CAI', nameEn: 'Cairo HQ', nameAr: 'المقر الرئيسي' });
    await branchRemoteDataSource.bulkCreate([{ code: 'BR-CAI', nameEn: 'Cairo HQ', nameAr: 'المقر الرئيسي' }]);
    await branchRemoteDataSource.update(5, { code: 'BR-CAI', nameEn: 'Cairo HQ', nameAr: 'المقر الرئيسي' });
    await branchRemoteDataSource.archive(5);
    await branchRemoteDataSource.restore(5);

    expect(mockedApiService.post).toHaveBeenCalledWith('branches', expect.objectContaining({ code: 'BR-CAI' }));
    expect(mockedApiService.post).toHaveBeenCalledWith('branches/bulk', { items: [expect.objectContaining({ code: 'BR-CAI' })] });
    expect(mockedApiService.put).toHaveBeenCalledWith('branches/5', expect.objectContaining({ code: 'BR-CAI' }));
    expect(mockedApiService.delete).toHaveBeenCalledWith('branches/5');
    expect(mockedApiService.post).toHaveBeenCalledWith('branches/5/restore', undefined);
  });
});
