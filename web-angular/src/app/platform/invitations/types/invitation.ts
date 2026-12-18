import * as z from 'zod/mini';
import type { Session } from '../../auth/session.public-api';

export const invitationPermissions = {
  view: 'UserInvitations:View',
  create: 'UserInvitations:Create',
  resend: 'UserInvitations:Resend',
  revoke: 'UserInvitations:Revoke',
} as const;

export function invitationsReadAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(invitationPermissions.view)
  );
}

export function invitationGrant(actor: Session | null, ...permissions: readonly string[]): boolean {
  return (
    !!actor &&
    invitationsReadAllowed(actor) &&
    !actor.tenantReadOnly &&
    permissions.every((permission) => actor.permissions.includes(permission))
  );
}

export const invitationId = z.uuid();
const timestamp = z.pipe(
  z.iso.datetime({ offset: true, local: true }),
  z.transform((value: string) => (/(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : value + 'Z')),
);
const companyId = z.int().check(z.positive());
const invitationSchema = z.object({
  id: invitationId,
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  userName: z.string(),
  roles: z.array(z.string()),
  companyIds: z.array(companyId),
  defaultCompanyId: companyId,
  status: z.enum(['pending', 'expired', 'accepted', 'revoked']),
  expiresOn: timestamp,
  createdOn: timestamp,
  acceptedOn: z.nullable(timestamp),
  revokedOn: z.nullable(timestamp),
});

export type Invitation = z.infer<typeof invitationSchema>;
export type InvitationCommand = 'resend' | 'revoke';

export function parseInvitation(body: unknown): Invitation {
  const result = invitationSchema.parse(body);
  if (!result.companyIds.includes(result.defaultCompanyId))
    throw Error('Invalid invitation company scope');
  return result;
}

export function parseInvitations(body: unknown): readonly Invitation[] {
  const rows = z.array(z.unknown()).parse(body).map(parseInvitation);
  if (new Set(rows.map((row) => row.id)).size !== rows.length) throw Error('Duplicate invitations');
  return rows;
}

export function actionableInvitation(row: Invitation): boolean {
  return row.status === 'pending' || row.status === 'expired';
}
