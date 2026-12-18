import { sessionFixture } from '../../auth/auth.fixture';
import { hasCompanyGrant, parseRoleClaims, parseUserPermissions, roleGrants } from './role';

describe('company authorization contracts', () => {
  it('keeps independent view and write authority and rejects system actors', () => {
    const actor = {
      ...sessionFixture,
      permissions: [roleGrants.viewPermissions, roleGrants.editPermissions],
    };
    expect(hasCompanyGrant(actor, roleGrants.viewPermissions)).toBe(true);
    expect(hasCompanyGrant(actor, roleGrants.editPermissions, true)).toBe(true);
    expect(
      hasCompanyGrant({ ...actor, tenantReadOnly: true }, roleGrants.editPermissions, true),
    ).toBe(false);
    expect(hasCompanyGrant({ ...actor, roles: ['super_admin'] }, roleGrants.viewPermissions)).toBe(
      false,
    );
    expect(hasCompanyGrant(actor, roleGrants.viewUserPermissions)).toBe(false);
  });

  it('rejects mismatched role claims and accepts legacy user grants without catalog ownership', () => {
    const role = {
      id: 'role-1',
      name: 'Auditor',
      isDeleted: false,
      isSystem: false,
      roleClaims: [],
    };
    expect(() => parseRoleClaims(role, 'role-2')).toThrow();
    const result = {
      userId: 'user-1',
      userName: 'Auditor',
      companyId: 2,
      companyName: 'Company',
      revision: 4,
      permissions: [
        {
          permission: 'Legacy:Read',
          moduleCode: '',
          submoduleCode: '',
          isDirect: true,
          inheritedFrom: [],
          isEffective: true,
          canGrant: false,
        },
      ],
    };
    expect(parseUserPermissions(result, 'user-1', 2)).toEqual(result);
    expect(() => parseUserPermissions(result, 'user-1', 3)).toThrow();
    expect(() =>
      parseUserPermissions(
        { ...result, permissions: [...result.permissions, ...result.permissions] },
        'user-1',
        2,
      ),
    ).toThrow();
  });
});
