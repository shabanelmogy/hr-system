import * as z from 'zod/mini';
import type { Session } from '../../auth/session.public-api';

export const roleGrants = {
  view: 'Roles:View',
  create: 'Roles:Create',
  edit: 'Roles:Edit',
  status: 'Roles:SetStatus',
  viewPermissions: 'RolePermissions:View',
  editPermissions: 'RolePermissions:Edit',
  viewUserPermissions: 'UserPermissions:View',
  editUserPermissions: 'UserPermissions:Edit',
} as const;

export function hasCompanyGrant(actor: Session | null, grant: string, write = false): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    (!write || !actor.tenantReadOnly) &&
    actor.permissions.includes(grant)
  );
}

export const rolesAllowed = (actor: Session | null) => hasCompanyGrant(actor, roleGrants.view);
export const roleId = z.string().check(
  z.minLength(1),
  z.maxLength(200),
  z.refine((value) => value.trim() === value && value !== '.' && value !== '..'),
);
const text = z.string().check(z.minLength(1));
const claimSchema = z.object({ displayValue: text, moduleCode: text, isSelected: z.boolean() });
const roleSchema = z.object({
  id: roleId,
  name: text,
  isDeleted: z.boolean(),
  isSystem: z.boolean(),
  roleClaims: z.nullable(z.array(claimSchema)),
});
const userChoice = z.object({
  permission: text,
  moduleCode: z.string(),
  submoduleCode: z.string(),
  isDirect: z.boolean(),
  inheritedFrom: z.array(text),
  isEffective: z.boolean(),
  canGrant: z.boolean(),
});
const userPermissionsSchema = z.object({
  userId: roleId,
  userName: text,
  companyId: z.int().check(z.positive()),
  companyName: text,
  revision: z.int().check(z.minimum(0)),
  permissions: z.array(userChoice),
});

export type Role = z.infer<typeof roleSchema>;
export type RoleClaim = z.infer<typeof claimSchema>;
export type UserPermissions = z.infer<typeof userPermissionsSchema>;
export const parseRole = (body: unknown): Role => roleSchema.parse(body);

export function parseRoles(body: unknown): readonly Role[] {
  const roles = z.array(roleSchema).parse(body);
  checkUnique(roles.map((role) => role.id));
  return roles;
}

export function parseRoleClaims(body: unknown, id: string) {
  const role = parseRole(body);
  if (role.id !== id || role.roleClaims === null) throw Error('Invalid role permissions target');
  checkUnique(role.roleClaims.map((claim) => claim.displayValue));
  return { ...role, roleClaims: role.roleClaims };
}

export function parseUserPermissions(
  body: unknown,
  id: string,
  companyId: number,
): UserPermissions {
  const result = userPermissionsSchema.parse(body);
  if (result.userId !== id || result.companyId !== companyId)
    throw Error('Invalid company permission scope');
  checkUnique(result.permissions.map((choice) => choice.permission));
  return result;
}

function checkUnique(ids: readonly string[]): void {
  if (new Set(ids).size !== ids.length) throw Error('Duplicate authorization records');
}
