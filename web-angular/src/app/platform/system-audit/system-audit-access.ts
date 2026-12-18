import { inject, InjectionToken } from '@angular/core';
import type { Session } from '../auth/session.public-api';

export function systemAuditAllowed(
  actor: { readonly roles: readonly string[]; readonly permissions: readonly string[] } | null,
): boolean {
  return (
    !!actor &&
    actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('SystemAuditTrail:View')
  );
}
export const AUDIT_SCOPE = new InjectionToken<'system' | 'company'>('audit scope', {
  factory: () => 'system',
});

export function companyAuditAllowed(actor: Session | null): boolean {
  return (
    !!actor?.tenantId &&
    actor.companyId > 0 &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('AuditTrail:View')
  );
}

export function injectAuditAccess(): (actor: Session | null) => boolean {
  return inject(AUDIT_SCOPE) === 'company' ? companyAuditAllowed : systemAuditAllowed;
}
