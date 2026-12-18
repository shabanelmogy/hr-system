import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../auth/session.public-api';

export function fileManagerAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    Boolean(actor.tenantId?.trim()) &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin')
  );
}

export const fileManagerGuard: CanActivateFn = () =>
  fileManagerAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
