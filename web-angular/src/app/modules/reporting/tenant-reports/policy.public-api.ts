import type { Session } from '../../../platform/auth/session.public-api';

export function tenantReportAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('CrystalReports:View')
  );
}
