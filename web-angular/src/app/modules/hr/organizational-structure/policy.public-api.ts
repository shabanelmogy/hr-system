import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const orgStructureGrants = {
  view: 'OrganizationalStructure:View',
  create: 'OrganizationalStructure:Create',
  edit: 'OrganizationalStructure:Edit',
  archive: 'OrganizationalStructure:Archive',
  restore: 'OrganizationalStructure:Restore',
  approveJobDescriptions: 'OrganizationalStructure:ApproveJobDescriptions',
} as const;

export function orgStructureReadAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(orgStructureGrants.view)
  );
}

export const orgStructureGuard: CanActivateFn = () =>
  orgStructureReadAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
