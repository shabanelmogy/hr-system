import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const attendanceGrants = {
  view: 'AttendanceDevices:View',
  create: 'AttendanceDevices:Create',
  edit: 'AttendanceDevices:Edit',
  setStatus: 'AttendanceDevices:SetStatus',
  editCredentials: 'AttendanceDevices:EditCredentials',
  createAgents: 'AttendanceAgents:Create',
  test: 'AttendanceDevices:Test',
  pullUsers: 'AttendanceDevices:PullUsers',
  pullAttendance: 'AttendanceDevices:PullAttendance',
  viewRaw: 'AttendanceDevices:ViewRaw',
} as const;

export function attendanceDevicesAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(attendanceGrants.view)
  );
}

export function attendanceRawAllowed(actor: Session | null): boolean {
  return (
    attendanceDevicesAllowed(actor) &&
    !!actor &&
    actor.permissions.includes(attendanceGrants.viewRaw)
  );
}

export const attendanceDevicesGuard: CanActivateFn = () =>
  attendanceDevicesAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

export const attendanceRawGuard: CanActivateFn = () =>
  attendanceRawAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
