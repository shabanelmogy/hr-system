import * as z from 'zod/mini';
import { hasCompanyGrant } from '../../roles/policy.public-api';
import type { Session } from '../../auth/session.public-api';

const int32 = z.int().check(z.minimum(1), z.maximum(2147483647));
const nonNegativeInt32 = z.int().check(z.minimum(0), z.maximum(2147483647));

export const userBranchAccessGrants = {
  view: 'UserBranchAccess:View',
  edit: 'UserBranchAccess:Edit',
} as const;

export const userBranchAccessModes = ['AllBranches', 'SelectedBranches'] as const;
export type UserBranchAccessMode = (typeof userBranchAccessModes)[number];

const branchOptionSchema = z.object({
  branchId: int32,
  code: z.string(),
  nameEn: z.string(),
  nameAr: z.string(),
  isActive: z.boolean(),
});

const userBranchAccessSchema = z.object({
  userId: z.string().check(z.minLength(1), z.maxLength(450)),
  userName: z.string(),
  companyId: int32,
  companyName: z.string(),
  mode: z.enum(userBranchAccessModes),
  selectedBranchIds: z.array(int32),
  revision: nonNegativeInt32,
  availableBranches: z.array(branchOptionSchema),
});

export type UserBranchAccessBranchOption = z.infer<typeof branchOptionSchema>;
export type UserBranchAccessRecord = z.infer<typeof userBranchAccessSchema>;

export interface ReplaceUserBranchAccessPayload {
  readonly mode: UserBranchAccessMode;
  readonly branchIds: readonly number[];
  readonly expectedRevision: number;
}

export function parseUserBranchAccess(value: unknown): UserBranchAccessRecord {
  return userBranchAccessSchema.parse(value);
}

export function branchAccessReadAllowed(identity: Session | null): boolean {
  return hasCompanyGrant(identity, userBranchAccessGrants.view);
}

export function branchAccessEditAllowed(identity: Session | null): boolean {
  return (
    identity !== null &&
    identity.tenantReadOnly !== true &&
    hasCompanyGrant(identity, userBranchAccessGrants.edit)
  );
}
