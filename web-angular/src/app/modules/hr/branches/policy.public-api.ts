import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const branchGrants = {
  view: 'OrganizationalStructure:View',
  create: 'OrganizationalStructure:Create',
  edit: 'OrganizationalStructure:Edit',
  archive: 'OrganizationalStructure:Archive',
  restore: 'OrganizationalStructure:Restore',
} as const;

export function branchesAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(branchGrants.view)
  );
}

export const branchesGuard: CanActivateFn = () =>
  branchesAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
