import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession } from '../auth/session.public-api';
import { hasCompanyGrant, roleGrants } from './types/role';

export { rolesAllowed, hasCompanyGrant, roleGrants } from './types/role';

export function companyAuthorizationGuard(grant: string): CanActivateFn {
  return () =>
    hasCompanyGrant(inject(AuthSession).readIdentity(), grant) || inject(Router).parseUrl('/home');
}

export const rolesGuard = companyAuthorizationGuard(roleGrants.view);
