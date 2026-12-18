import { apiService } from '@/src/core/api';
import { administrationRemoteDataSource } from './administration-remote-data-source';

jest.mock('@/src/core/api', () => ({
  ...jest.requireActual('@/src/core/api'),
  apiService: {
    delete: jest.fn(),
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

describe('administration remote data source', () => {
  beforeEach(() => jest.clearAllMocks());

  const managedUser = {
    id: 'user-1',
    firstName: 'Test',
    lastName: 'User',
    userName: 'test.user',
    email: 'test@example.com',
    isDisabled: false,
    isLocked: false,
    profilePicture: null,
    roles: ['admin'],
    companyIds: [1],
    defaultCompanyId: 1,
    lifecycleStatus: 'active',
    archivedOn: null,
    archiveReason: null,
  } as const;

  it('preserves encoded role and invitation endpoint contracts', async () => {
    (apiService.put as jest.Mock).mockResolvedValue(undefined);
    (apiService.delete as jest.Mock).mockResolvedValue(undefined);

    await administrationRemoteDataSource.toggleRole('role/a');
    await administrationRemoteDataSource.revokeInvitation('invite/a');
    await administrationRemoteDataSource.revokeUserSessions('user+a@example.com');

    expect(apiService.put).toHaveBeenNthCalledWith(1, 'roles/toggle/role%2Fa', undefined);
    expect(apiService.delete).toHaveBeenCalledWith('userinvitations/revoke/invite%2Fa');
    expect(apiService.put).toHaveBeenNthCalledWith(
      2,
      'auth/revokeRefreshTokenByUserId?userId=user%2Ba%40example.com',
      undefined,
    );
  });

  it('rejects malformed managed-user responses at the transport boundary', async () => {
    (apiService.get as jest.Mock).mockResolvedValue([{ id: 'user-1' }]);
    await expect(administrationRemoteDataSource.getUsers()).rejects.toThrow();
  });

  it('accepts stable lifecycle names and rejects numeric lifecycle strings', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce([managedUser]);
    await expect(administrationRemoteDataSource.getUsers()).resolves.toEqual([managedUser]);

    (apiService.get as jest.Mock).mockResolvedValueOnce([
      { ...managedUser, lifecycleStatus: '0' },
    ]);
    await expect(administrationRemoteDataSource.getUsers()).rejects.toThrow();
  });

  it('posts the archive reason and restores without a body', async () => {
    (apiService.post as jest.Mock).mockResolvedValue(undefined);

    await administrationRemoteDataSource.archiveUser('user-1', 'Left the company');
    await administrationRemoteDataSource.restoreUser('user-1');

    expect(apiService.post).toHaveBeenNthCalledWith(1, 'users/archive/user-1', {
      reason: 'Left the company',
    });
    expect(apiService.post).toHaveBeenNthCalledWith(2, 'users/restore/user-1', undefined);
  });

  it('requires authoritative module ownership on role permission claims', async () => {
    const role = {
      id: 'role-1',
      name: 'Auditor',
      isSystem: false,
      isDeleted: false,
      roleClaims: [
        { displayValue: 'Users:View', moduleCode: 'platform', isSelected: true },
      ],
    };
    (apiService.get as jest.Mock).mockResolvedValueOnce(role);
    await expect(administrationRemoteDataSource.getRoleClaims('role-1')).resolves.toEqual(role);

    (apiService.get as jest.Mock).mockResolvedValueOnce({
      ...role,
      roleClaims: [{ displayValue: 'Users:View', isSelected: true }],
    });
    await expect(administrationRemoteDataSource.getRoleClaims('role-1')).rejects.toThrow();
  });

  it('accepts only permission material for the requested user and active company', async () => {
    const material = { userId: 'user-1', userName: 'Test User', companyId: 1, companyName: 'Company A', revision: 0, permissions: [{ permission: 'Users:View', moduleCode: 'platform', submoduleCode: 'Users', isDirect: false, inheritedFrom: ['Auditor'], isEffective: true, canGrant: true }] };
    (apiService.get as jest.Mock).mockResolvedValueOnce(material);
    await expect(administrationRemoteDataSource.getUserPermissions('user-1', 1)).resolves.toEqual(material);
    (apiService.get as jest.Mock).mockResolvedValueOnce({ ...material, companyId: 2 });
    await expect(administrationRemoteDataSource.getUserPermissions('user-1', 1)).rejects.toThrow('active company scope');
  });
});
