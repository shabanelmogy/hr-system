import { inject, InjectionToken } from '@angular/core';
import type { Session } from '../auth/session.public-api';

type ErrorLogActor = {
  readonly roles: readonly string[];
  readonly permissions: readonly string[];
  readonly tenantReadOnly: boolean;
};

const hasRole = (actor: ErrorLogActor | null) =>
  !!actor && actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin');
const hasPermission = (actor: ErrorLogActor | null, permission: string) =>
  !!actor && hasRole(actor) && actor.permissions.includes(permission);

export function systemErrorLogsAllowed(actor: ErrorLogActor | null): boolean {
  return hasPermission(actor, 'SystemErrorLogs:View');
}
export function systemErrorLogDetailsAllowed(actor: ErrorLogActor | null): boolean {
  return systemErrorLogsAllowed(actor) && hasPermission(actor, 'SystemErrorLogs:ViewDetails');
}
export function systemErrorLogExportAllowed(actor: ErrorLogActor | null): boolean {
  return systemErrorLogsAllowed(actor) && hasPermission(actor, 'SystemErrorLogs:Export');
}
export function errorLogSettingsAllowed(actor: ErrorLogActor | null): boolean {
  return hasPermission(actor, 'ErrorLogSettings:View');
}
export function errorLogSettingsEditAllowed(actor: ErrorLogActor | null): boolean {
  return (
    errorLogSettingsAllowed(actor) &&
    hasPermission(actor, 'ErrorLogSettings:Edit') &&
    actor?.tenantReadOnly === false
  );
}
export const ERROR_LOG_SCOPE = new InjectionToken<'system' | 'company'>('error log scope', {
  factory: () => 'system',
});

export function companyErrorLogsAllowed(actor: Session | null): boolean {
  return (
    !!actor?.tenantId &&
    actor.companyId > 0 &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('ErrorLogs:View')
  );
}

export function injectErrorLogAccess() {
  const scope = inject(ERROR_LOG_SCOPE);
  if (scope === 'system')
    return {
      read: systemErrorLogsAllowed,
      detail: systemErrorLogDetailsAllowed,
      export: systemErrorLogExportAllowed,
    };
  return {
    read: companyErrorLogsAllowed,
    detail: (actor: Session | null) =>
      companyErrorLogsAllowed(actor) && !!actor?.permissions.includes('ErrorLogs:ViewDetails'),
    export: (actor: Session | null) =>
      companyErrorLogsAllowed(actor) && !!actor?.permissions.includes('ErrorLogs:Export'),
  };
}
