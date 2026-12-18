import type { UserRecord } from './types/user';

/** Synthetic company user for deterministic tests only. */
export const userFixture: UserRecord = {
  id: 'user-1',
  firstName: 'Sara',
  lastName: 'Hassan',
  userName: 'sara',
  email: 'sara@example.test',
  isDisabled: false,
  isLocked: false,
  profilePicture: null,
  roles: ['admin'],
  companyIds: [1, 2],
  defaultCompanyId: 1,
  lifecycleStatus: 'active',
  archivedOn: null,
  archiveReason: null,
};

export const userPageFixture = (items: readonly UserRecord[] = [userFixture]) => ({
  items,
  metaData: {
    currentPage: 1,
    totalPages: items.length ? 1 : 0,
    pageSize: 10,
    pageNumber: 1,
    totalCount: items.length,
    hasPrev: false,
    hasNext: false,
  },
});
