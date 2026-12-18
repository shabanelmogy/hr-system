import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../../platform/auth/session.public-api';

export const addressTypeGrants = {
  view: 'AddressTypes:View',
  create: 'AddressTypes:Create',
  edit: 'AddressTypes:Edit',
  archive: 'AddressTypes:Archive',
  restore: 'AddressTypes:Restore',
} as const;

export function addressTypesAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    Boolean(actor.tenantId?.trim()) &&
    (actor.companyId ?? 0) > 0 &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(addressTypeGrants.view)
  );
}

export const addressTypesGuard: CanActivateFn = () =>
  addressTypesAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
