import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const tenantCrystalReportGrants = {
  view: 'CrystalReports:View',
  create: 'CrystalReports:Create',
  upload: 'CrystalReports:Upload',
  publish: 'CrystalReports:Publish',
  download: 'CrystalReports:Download',
  archive: 'CrystalReports:Archive',
  viewAccess: 'CrystalReports:ViewAccess',
  editAccess: 'CrystalReports:EditAccess',
} as const;

export interface TenantCrystalReportCapabilities {
  readonly view: boolean;
  readonly viewAccess: boolean;
  readonly create: boolean;
  readonly download: boolean;
  readonly downloadVersion: boolean;
  readonly upload: boolean;
  readonly publish: boolean;
  readonly access: boolean;
  readonly remove: boolean;
}

export function tenantReportAllowed(actor: Session | null): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(tenantCrystalReportGrants.view)
  );
}

export function tenantCrystalReportCapabilities(
  actor: Session | null,
): TenantCrystalReportCapabilities {
  const view = tenantReportAllowed(actor);
  const writable = view && !actor?.tenantReadOnly;
  const has = (permission: string) => Boolean(actor?.permissions.includes(permission));
  return {
    view,
    viewAccess: view && has(tenantCrystalReportGrants.viewAccess),
    create: writable && has(tenantCrystalReportGrants.create),
    download: view && has(tenantCrystalReportGrants.download),
    downloadVersion: view && has(tenantCrystalReportGrants.download),
    upload: writable && has(tenantCrystalReportGrants.upload),
    publish: writable && has(tenantCrystalReportGrants.publish),
    access: writable && has(tenantCrystalReportGrants.editAccess),
    remove: writable && has(tenantCrystalReportGrants.archive),
  };
}

export const tenantCrystalReportManagerGuard: CanActivateFn = () =>
  tenantReportAllowed(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');
