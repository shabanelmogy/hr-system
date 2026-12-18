import { userFixture, userPageFixture } from '../user.fixture';
import {
  defaultUserQuery,
  parseRoleOptions,
  parseUserPage,
  userGrant,
  userQueryParameters,
  usersReadAllowed,
} from './user';

const actor = (overrides: Partial<Parameters<typeof usersReadAllowed>[0] & object> = {}) => ({
  roles: ['admin'],
  permissions: ['Users:View', 'Users:Edit', 'Roles:View'],
  sessionScope: 'company' as const,
  tenantReadOnly: false,
  ...overrides,
});

describe('User contracts', () => {
  it('sends the existing management query and validates the returned page', () => {
    const { params } = userQueryParameters({ ...defaultUserQuery, searchValue: 'sa' });
    expect(params).toEqual({
      pageNumber: '1',
      pageSize: '10',
      columnName: 'name',
      operation: 'Contains',
      sortDirection: 'ASC',
      includeArchived: 'false',
      searchValue: 'sa',
    });
    expect(parseUserPage(userPageFixture(), defaultUserQuery).items).toHaveLength(1);
    expect(() =>
      parseUserPage(
        userPageFixture([{ ...userFixture, lifecycleStatus: 'archived' }]),
        defaultUserQuery,
      ),
    ).toThrow();
    expect(() => userQueryParameters({ ...defaultUserQuery, pageSize: 51 })).toThrow();
  });

  it('offers only live roles, sorted by name', () => {
    expect(
      parseRoleOptions([
        { id: '2', name: 'user', isDeleted: false, roleClaims: null, isSystem: false },
        { id: '1', name: 'admin', isDeleted: false, roleClaims: null, isSystem: true },
        { id: '3', name: 'old', isDeleted: true, roleClaims: null, isSystem: false },
      ]).map((role) => role.name),
    ).toEqual(['admin', 'user']);
  });

  it('keeps company users out of the system session and read-only tenants', () => {
    expect(usersReadAllowed(actor())).toBe(true);
    expect(usersReadAllowed(actor({ permissions: [] }))).toBe(false);
    expect(usersReadAllowed(actor({ sessionScope: 'system' }))).toBe(false);
    expect(usersReadAllowed(actor({ roles: ['super_admin'] }))).toBe(false);
    expect(userGrant(actor(), 'Users:Edit', 'Roles:View')).toBe(true);
    expect(userGrant(actor({ tenantReadOnly: true }), 'Users:Edit')).toBe(false);
    expect(userGrant(actor(), 'Users:Archive')).toBe(false);
  });
});
