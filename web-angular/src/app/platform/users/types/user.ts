import * as z from 'zod/mini';

const int32 = z.int().check(z.minimum(1), z.maximum(2147483647));
const nonNegativeInt32 = z.int().check(z.minimum(0), z.maximum(2147483647));
const id = z.string().check(
  z.minLength(1),
  z.maxLength(200),
  z.refine((value) => value.trim() === value),
);
const timestamp = z
  .string()
  .check(
    z.refine((value) => /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))),
  );

/** Exact grants of the existing Users API (PlatformPermissions). */
export const userPermissions = {
  view: 'Users:View',
  create: 'Users:Create',
  edit: 'Users:Edit',
  resetPassword: 'Users:ResetPassword',
  setStatus: 'Users:SetStatus',
  unlock: 'Users:Unlock',
  archive: 'Users:Archive',
  restore: 'Users:Restore',
  viewRoles: 'Roles:View',
} as const;

export const userSortColumns = ['name', 'userName', 'email'] as const;
export type UserSortColumn = (typeof userSortColumns)[number];
/** The API caps management pages at 50 rows. */
export const userPageSizes = [10, 25, 50] as const;

export const userQuerySchema = z.strictObject({
  pageNumber: int32,
  pageSize: z.int().check(z.minimum(1), z.maximum(50)),
  columnName: z.enum(userSortColumns),
  operation: z.literal('Contains'),
  sortDirection: z.enum(['ASC', 'DESC']),
  searchValue: z.optional(z.string().check(z.maxLength(256))),
  includeArchived: z.boolean(),
});
export type UserQuery = z.infer<typeof userQuerySchema>;
export const defaultUserQuery: UserQuery = Object.freeze({
  pageNumber: 1,
  pageSize: 10,
  columnName: 'name',
  operation: 'Contains',
  sortDirection: 'ASC',
  searchValue: '',
  includeArchived: false,
});

const userSchema = z.object({
  id,
  firstName: z.string(),
  lastName: z.string(),
  userName: z.string(),
  email: z.string(),
  isDisabled: z.boolean(),
  isLocked: z.boolean(),
  profilePicture: z.optional(z.nullable(z.string())),
  roles: z.array(z.string()).check(z.maxLength(100)),
  companyIds: z.array(int32).check(z.maxLength(1000)),
  defaultCompanyId: z.nullable(int32),
  lifecycleStatus: z.enum(['active', 'archived']),
  archivedOn: z.nullable(timestamp),
  archiveReason: z.nullable(z.string()),
});
export type UserRecord = z.infer<typeof userSchema>;

const pageSchema = z.object({
  items: z.array(userSchema).check(z.maxLength(50)),
  metaData: z.object({
    currentPage: int32,
    totalPages: nonNegativeInt32,
    pageSize: z.int().check(z.minimum(1), z.maximum(50)),
    pageNumber: int32,
    totalCount: nonNegativeInt32,
    hasPrev: z.boolean(),
    hasNext: z.boolean(),
  }),
});
export type UserPage = z.infer<typeof pageSchema>;

const companyOptionSchema = z.object({
  id: int32,
  nameAr: z.string(),
  nameEn: z.string(),
  isActive: z.boolean(),
});
export type UserCompanyOption = z.infer<typeof companyOptionSchema>;

const roleSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1), z.maxLength(256)),
  isDeleted: z.boolean(),
});
export interface UserRoleOption {
  readonly id: string;
  readonly name: string;
}

export function userQueryParameters(input: unknown): {
  readonly query: UserQuery;
  readonly params: Record<string, string>;
} {
  const query = userQuerySchema.parse(input);
  const params: Record<string, string> = {
    pageNumber: String(query.pageNumber),
    pageSize: String(query.pageSize),
    columnName: query.columnName,
    operation: query.operation,
    sortDirection: query.sortDirection,
    includeArchived: String(query.includeArchived),
  };
  if (query.searchValue) params['searchValue'] = query.searchValue;
  return { query: Object.freeze(query), params };
}

export function parseUserPage(input: unknown, request: UserQuery): UserPage {
  const page = pageSchema.parse(input);
  const { metaData } = page;
  if (
    metaData.currentPage !== request.pageNumber ||
    metaData.pageSize !== request.pageSize ||
    metaData.totalPages !== Math.ceil(metaData.totalCount / metaData.pageSize) ||
    page.items.length > metaData.pageSize ||
    new Set(page.items.map((item) => item.id)).size !== page.items.length ||
    page.items.some((item) => !request.includeArchived && item.lifecycleStatus !== 'active')
  )
    throw Error('Invalid user page response');
  return page;
}

export function parseUser(input: unknown): UserRecord {
  return userSchema.parse(input);
}

export function parseUserId(input: unknown): string {
  return id.parse(input);
}

export function parseCompanyOptions(input: unknown): readonly UserCompanyOption[] {
  const options = z.array(companyOptionSchema).parse(input);
  if (new Set(options.map((option) => option.id)).size !== options.length)
    throw Error('Invalid user company options');
  return options;
}

/** Selectable roles for assignment; archived roles are not offered (web-next parity). */
export function parseRoleOptions(input: unknown): readonly UserRoleOption[] {
  const roles = z.array(roleSchema).parse(input);
  return roles
    .filter((role) => !role.isDeleted)
    .map((role) => ({ id: role.id, name: role.name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

interface Actor {
  readonly roles: readonly string[];
  readonly permissions: readonly string[];
  readonly sessionScope?: 'company' | 'system' | undefined;
  readonly tenantReadOnly: boolean;
}

/** Company users are managed inside a company session; the system session has no tenant users. */
export function usersReadAllowed(actor: Actor | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(userPermissions.view)
  );
}

export function userGrant(actor: Actor | null, ...permissions: readonly string[]): boolean {
  return (
    usersReadAllowed(actor) &&
    !actor!.tenantReadOnly &&
    permissions.every((permission) => actor!.permissions.includes(permission))
  );
}

export const userFullName = (user: Pick<UserRecord, 'firstName' | 'lastName'>): string =>
  [user.firstName, user.lastName].filter((part) => part.trim()).join(' ');
