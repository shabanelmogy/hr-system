import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const appointmentGrants = {
  view: 'Appointments:View',
  create: 'Appointments:Create',
  edit: 'Appointments:Edit',
  delete: 'Appointments:Delete',
} as const;

export function isCompanyActor(actor: Session | null): actor is Session {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin')
  );
}

export function appointmentsReadAllowed(actor: Session | null): boolean {
  return isCompanyActor(actor) && actor.permissions.includes(appointmentGrants.view);
}

export function canCreateAppointment(actor: Session | null): boolean {
  return (
    appointmentsReadAllowed(actor) &&
    !!actor &&
    !actor.tenantReadOnly &&
    actor.permissions.includes(appointmentGrants.create)
  );
}

export function canEditAppointment(actor: Session | null): boolean {
  return (
    appointmentsReadAllowed(actor) &&
    !!actor &&
    !actor.tenantReadOnly &&
    actor.permissions.includes(appointmentGrants.edit)
  );
}

export function canDeleteAppointment(actor: Session | null): boolean {
  return (
    appointmentsReadAllowed(actor) &&
    !!actor &&
    !actor.tenantReadOnly &&
    actor.permissions.includes(appointmentGrants.delete)
  );
}

export const appointmentsGuard: CanActivateFn = () =>
  appointmentsReadAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
