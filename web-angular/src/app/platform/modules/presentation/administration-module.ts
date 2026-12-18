import type { Session } from '../../auth/session.public-api';
import { companyAuditAllowed } from '../../system-audit/policy.public-api';
import { companyErrorLogsAllowed } from '../../system-error-logs/policy.public-api';
import { emailTemplateAllowed } from '../../email-templates/policy.public-api';
import { invitationsReadAllowed } from '../../invitations/policy.public-api';
import { messageLogsAllowed } from '../../message-logs/policy.public-api';
import { rolesAllowed } from '../../roles/policy.public-api';
import { usersReadAllowed } from '../../users/policy.public-api';
import type { AccessibleModule } from '../types/module-contracts';

export const administrationModuleCode = 'administration';

/** Client-composed launcher card (as in web-next); each page keeps its own guard. */
export function administrationModule(
  identity: Session | null,
  text: (key: string) => string,
  includeBranches = false,
  includeCrystalReports = false,
): AccessibleModule | null {
  const submodules = [
    ...(usersReadAllowed(identity)
      ? [
          {
            code: 'users',
            name: text('menu.users'),
            requiredPermissions: [],
            entryPath: '/administration/users',
          },
        ]
      : []),
    ...(invitationsReadAllowed(identity)
      ? [
          {
            code: 'invitations',
            name: text('menu.invitationsManagement'),
            requiredPermissions: [],
            entryPath: '/administration/invitations',
          },
        ]
      : []),
    ...(rolesAllowed(identity)
      ? [
          {
            code: 'roles',
            name: text('menu.roles'),
            requiredPermissions: [],
            entryPath: '/administration/roles',
          },
        ]
      : []),
    ...(emailTemplateAllowed(identity)
      ? [
          {
            code: 'email-templates',
            name: text('menu.emailTemplates'),
            requiredPermissions: [],
            entryPath: '/administration/email-templates',
          },
        ]
      : []),
    ...(messageLogsAllowed(identity)
      ? [
          {
            code: 'message-logs',
            name: text('menu.messageLogs'),
            requiredPermissions: [],
            entryPath: '/administration/message-logs',
          },
        ]
      : []),
    ...(companyAuditAllowed(identity)
      ? [
          {
            code: 'company-audit',
            name: text('menu.auditTrail'),
            requiredPermissions: [],
            entryPath: '/advanced-tools/audit-trail',
          },
        ]
      : []),
    ...(companyErrorLogsAllowed(identity)
      ? [
          {
            code: 'company-error-logs',
            name: text('menu.errorLogs'),
            requiredPermissions: [],
            entryPath: '/advanced-tools/error-logs',
          },
        ]
      : []),
    ...(includeBranches
      ? [
          {
            code: 'branches',
            name: text('organizationalStructure.resources.branches'),
            requiredPermissions: [],
            entryPath: '/administration/branches',
          },
        ]
      : []),
    ...(includeCrystalReports
      ? [
          {
            code: 'crystal-reports',
            name: text('menu.crystalReportsManagement'),
            requiredPermissions: [],
            entryPath: '/administration/crystal-reports',
          },
        ]
      : []),
  ];
  return submodules.length
    ? {
        code: administrationModuleCode,
        name: text('menu.administration'),
        isDefault: true,
        submodules,
      }
    : null;
}
