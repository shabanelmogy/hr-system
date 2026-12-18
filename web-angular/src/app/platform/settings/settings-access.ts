import type { Session } from '../auth/session.public-api';

export function companySettingAllowed(
  actor: Session | null,
  grant: string,
  write = false,
): boolean {
  return (
    !!actor?.tenantId &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(grant) &&
    (!write || !actor.tenantReadOnly)
  );
}
