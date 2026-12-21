import { ModuleContextControl } from '../../platform/modules/controls.public-api';
import { groupAdministrationNavigation } from './administration-navigation';
import {
  accountingNavigationEntries,
  resolveAccountingNavigationPath,
} from './accounting-navigation';
import {
  languageTranslationGuard,
  translationAllowed,
} from '../../platform/language-translation/policy.public-api';
import { tenantAdministrationEntries } from './tenant-navigation';
import { TabularFileService } from '../../modules/reporting/collection-export/export.public-api';
import { TABULAR_FILE_WRITER } from '../../shared/data/public-api';
import {
  errorLogSettingsGuard,
  systemErrorLogsAllowed,
  systemErrorLogsGuard,
  companyErrorLogsAllowed,
  companyErrorLogsGuard,
  ERROR_LOG_SCOPE,
} from '../../platform/system-error-logs/policy.public-api';
import {
  systemAuditAllowed,
  systemAuditGuard,
  companyAuditAllowed,
  companyAuditGuard,
  AUDIT_SCOPE,
} from '../../platform/system-audit/policy.public-api';
import { tenantAdminsGuard } from '../../platform/tenant-admins/policy.public-api';
import { usersGuard, usersReadAllowed } from '../../platform/users/policy.public-api';
import { branchesGuard } from '../../platform/branches/policy.public-api';
import { appointmentsGuard } from '../../modules/crm/appointments/policy.public-api';
import { orgStructureGuard } from '../../modules/hr/organizational-structure/policy.public-api';
import {
  attendanceDevicesGuard,
  attendanceRawGuard,
} from '../../modules/hr/attendance-devices/policy.public-api';
import {
  envelopeAmendmentsGuard,
  positionEnvelopesGuard,
  staffingRequestsGuard,
  workforceBudgetsGuard,
  workforceHubGuard,
  workforcePlansGuard,
  workforceTraceGuard,
} from '../../modules/hr/workforce-planning/policy.public-api';
import { recruitmentGuard } from '../../modules/hr/recruitment/policy.public-api';
import {
  accountDeterminationGuard,
  accountingSettingsGuard,
  accountsGuard,
  costCentersGuard,
  currenciesGuard,
  accountTypesGuard,
  fiscalYearsGuard,
  ledgerSetupHubGuard,
} from '../../modules/accounting/ledger-setup/policy.public-api';
import {
  fileManagerAllowed,
  fileManagerGuard,
} from '../../platform/file-manager/policy.public-api';
import {
  addressTypesAllowed,
  addressTypesGuard,
} from '../../modules/reference-data/geographical-information/address-types/policy.public-api';
import {
  companyAuthorizationGuard,
  roleGrants,
  rolesAllowed,
  rolesGuard,
} from '../../platform/roles/policy.public-api';
import {
  invitationsGuard,
  invitationsReadAllowed,
} from '../../platform/invitations/policy.public-api';
import {
  emailTemplateAllowed,
  emailTemplatesGuard,
} from '../../platform/email-templates/policy.public-api';
import {
  messageLogsAllowed,
  messageLogsGuard,
} from '../../platform/message-logs/policy.public-api';
import {
  tenantReadAllowed,
  tenantRouteGuard,
  tenantCreateRouteGuard,
} from '../../platform/tenants/management/policy.public-api';
import { globalGeographyEntries } from './global-geography-navigation';
import {
  countryReadAllowed,
  countryRouteGuard,
} from '../../modules/reference-data/geographical-information/countries/policy.public-api';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { NavigationEnd } from '@angular/router';
import {
  districtReadAllowed,
  districtRouteGuard,
} from '../../modules/reference-data/geographical-information/districts/policy.public-api';
import {
  stateReadAllowed,
  stateRouteGuard,
} from '../../modules/reference-data/geographical-information/states/policy.public-api';
import {
  globalTemplateManagerGuard,
  globalTemplateManagerAllowed,
  globalReportConsumerGuard,
  GlobalReportView,
  globalReportAllowed,
} from '../../modules/reporting/public-api';
import { tenantCrystalReportManagerGuard } from '../../modules/reporting/tenant-reports/policy.public-api';
import {
  SYSTEM_ERROR_LOG_REPORT,
  SystemErrorLogService,
} from '../../platform/system-error-logs/public-api';
import { SystemAuditService } from '../../platform/system-audit/public-api';
import { AuthSession } from '../../platform/auth/session.public-api';
import { Router } from '@angular/router';
import { Component, computed, inject, isDevMode } from '@angular/core';
import { RouterOutlet, type CanActivateFn, type Routes } from '@angular/router';
import { unsavedNavigationGuard } from '../../shared/data/public-api';
import {
  FiscalContextControl,
  FiscalContextState,
} from '../../modules/accounting/fiscal-year-context/public-api';
import { LocalizationRuntime } from '../../platform/localization/public-api';
import { ModuleCatalogState, ModuleContextState } from '../../platform/modules/public-api';
import {
  shellRoutes,
  SHELL_CONTEXT_COMPONENT,
  SHELL_APPLICATION_COMPONENT,
  SHELL_CONTEXT_FEEDBACK,
  type ShellContextFeedback,
  SHELL_ADDITIONAL_NAVIGATION,
  type ShellNavigationContribution,
} from '../../shell/public-api';
// Component lifetime disposes the shared catalog on public navigation/logout,
// even when Angular retains the lazy route's environment injector.
@Component({
  selector: 'erp-authenticated-application',
  imports: [RouterOutlet],
  templateUrl: './authenticated-routes.html',
  providers: [
    { provide: TABULAR_FILE_WRITER, useExisting: TabularFileService },
    {
      provide: SHELL_ADDITIONAL_NAVIGATION,
      useFactory: (
        auth: AuthSession,
        locale: LocalizationRuntime,
        router: Router,
        modules: ModuleCatalogState,
      ): ShellNavigationContribution => {
        void locale.loadNamespace('reporting');
        void locale.loadNamespace('platform-advanced-tools');
        void locale.loadNamespace('accounting');
        void locale.loadNamespace('hr-org-structure');
        const currentPath = toSignal(
          router.events.pipe(
            filter((event): event is NavigationEnd => event instanceof NavigationEnd),
            map((event) => event.urlAfterRedirects.split('?')[0] ?? ''),
          ),
          { initialValue: router.url.split('?')[0] ?? '' },
        );
        return {
          dataEntries: computed(() => [
            ...globalGeographyEntries(
              auth.readIdentity(),
              (key) => locale.translate(key),
              currentPath(),
            ),
            ...tenantAdministrationEntries(
              auth.readIdentity(),
              (key) => locale.translate(key),
              currentPath(),
            ),
            ...(addressTypesAllowed(auth.readIdentity())
              ? [
                  {
                    id: 'address-types',
                    label: locale.translate('menu.addressTypes'),
                    icon: 'location' as const,
                    selected: currentPath() === '/basic-data/address-types',
                  },
                ]
              : []),
          ]),
          entries: computed(() => [
            ...groupAdministrationNavigation(
              [
                ...(systemErrorLogsAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'system-error-logs',
                        label: locale.translate('menu.systemErrorLogs'),
                        icon: 'assessment' as const,
                        selected: currentPath() === '/super-admin/error-logs',
                      },
                    ]
                  : []),
                ...(usersReadAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'users',
                        label: locale.translate('menu.users'),
                        icon: 'team' as const,
                        selected: currentPath() === '/administration/users',
                      },
                    ]
                  : []),
                ...(invitationsReadAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'invitations',
                        label: locale.translate('menu.invitationsManagement'),
                        icon: 'forward' as const,
                        selected: currentPath() === '/administration/invitations',
                      },
                    ]
                  : []),
                ...(rolesAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'roles',
                        label: locale.translate('menu.roles'),
                        icon: 'admin' as const,
                        selected:
                          currentPath() === '/administration/roles' ||
                          currentPath().startsWith('/administration/manage-role-permissions/'),
                      },
                    ]
                  : []),
                ...(emailTemplateAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'email-templates',
                        label: locale.translate('menu.emailTemplates'),
                        icon: 'forward' as const,
                        selected: currentPath() === '/administration/email-templates',
                      },
                    ]
                  : []),
                ...(companyAuditAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'company-audit',
                        label: locale.translate('menu.auditTrail'),
                        icon: 'history' as const,
                        selected: currentPath() === '/advanced-tools/audit-trail',
                      },
                    ]
                  : []),
                ...(companyErrorLogsAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'company-error-logs',
                        label: locale.translate('menu.errorLogs'),
                        icon: 'category' as const,
                        selected: currentPath() === '/advanced-tools/error-logs',
                      },
                    ]
                  : []),
                ...(messageLogsAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'message-logs',
                        label: locale.translate('menu.messageLogs'),
                        icon: 'forward' as const,
                        selected: currentPath() === '/administration/message-logs',
                      },
                    ]
                  : []),
                ...(modules.branchesVisible()
                  ? [
                      {
                        id: 'branches',
                        label: locale.translate('organizationalStructure.resources.branches'),
                        icon: 'building' as const,
                        selected: currentPath() === '/administration/branches',
                      },
                    ]
                  : []),
                ...(modules.crystalReportsVisible()
                  ? [
                      {
                        id: 'tenant-crystal-reports',
                        label: locale.translate('menu.crystalReportsManagement'),
                        icon: 'report' as const,
                        selected: currentPath() === '/administration/crystal-reports',
                      },
                    ]
                  : []),
                {
                  id: 'settings',
                  label: locale.translate('menu.settings'),
                  icon: 'settings' as const,
                  selected: currentPath() === '/administration/settings',
                },
                ...(translationAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'language-translation',
                        label: locale.translate('menu.languageTranslation'),
                        icon: 'language' as const,
                        selected: currentPath() === '/administration/language-translation',
                      },
                    ]
                  : []),
                ...(systemAuditAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'system-audit',
                        label: locale.translate('menu.auditTrail'),
                        icon: 'history' as const,
                        selected: currentPath() === '/super-admin/audit-trail',
                      },
                    ]
                  : []),
                ...(auth.readIdentity()?.permissions.includes('SystemHealth:View')
                  ? [
                      {
                        id: 'system-health',
                        label: locale.translate('menu.healthCheck'),
                        icon: 'assessment' as const,
                        selected: currentPath() === '/advanced-tools/health-check',
                      },
                    ]
                  : []),
                ...(auth.readIdentity()?.permissions.includes('SystemApiDocs:View')
                  ? [
                      {
                        id: 'system-api-docs',
                        label: locale.translate('menu.apiEndpoints'),
                        icon: 'openInNew' as const,
                        selected: currentPath() === '/advanced-tools/api-endpoints',
                      },
                    ]
                  : []),
                ...(auth.readIdentity()?.permissions.includes('Hangfire:View')
                  ? [
                      {
                        id: 'hangfire-dashboard',
                        label: locale.translate('menu.hangfireDashboard'),
                        icon: 'history' as const,
                        selected: currentPath() === '/advanced-tools/hangfire-dashboard',
                      },
                    ]
                  : []),
                ...(globalTemplateManagerAllowed(auth.readIdentity())
                  ? [
                      {
                        id: 'global-template-manager',
                        label: locale.translate('globalTemplates.title', 'reporting'),
                        icon: 'report' as const,
                      },
                    ]
                  : []),
              ],
              locale.translate('menu.administration'),
            ),
            ...(fileManagerAllowed(auth.readIdentity())
              ? [
                  {
                    id: 'company-extras',
                    label: locale.translate('menu.extras'),
                    icon: 'settings' as const,
                    children: [
                      {
                        id: 'company-file-manager',
                        label: locale.translate('menu.filemanager'),
                        icon: 'download' as const,
                        selected: currentPath() === '/files',
                      },
                    ],
                  },
                ]
              : []),
            ...accountingNavigationEntries(
              auth.readIdentity(),
              (key, namespace) => locale.translate(key, namespace),
              currentPath(),
            ),
          ]),
          activate: (id) => {
            const accountingTarget = resolveAccountingNavigationPath(id, auth.readIdentity());
            if (accountingTarget) {
              void router.navigateByUrl(accountingTarget);
              return true;
            }
            if (id === 'company-file-manager' && fileManagerAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/files');
              return true;
            }
            if (id === 'system-error-logs' && systemErrorLogsAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/error-logs');
              return true;
            }
            if (id === 'users' && usersReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/users');
              return true;
            }
            if (id === 'invitations' && invitationsReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/invitations');
              return true;
            }
            if (id === 'roles' && rolesAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/roles');
              return true;
            }
            if (id === 'branches' && modules.branchesVisible()) {
              void router.navigateByUrl('/administration/branches');
              return true;
            }
            if (id === 'tenant-crystal-reports' && modules.crystalReportsVisible()) {
              void router.navigateByUrl('/administration/crystal-reports');
              return true;
            }
            if (id === 'email-templates' && emailTemplateAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/email-templates');
              return true;
            }
            if (id === 'message-logs' && messageLogsAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/message-logs');
              return true;
            }
            if (id === 'company-audit' && companyAuditAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/advanced-tools/audit-trail');
              return true;
            }
            if (id === 'company-error-logs' && companyErrorLogsAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/advanced-tools/error-logs');
              return true;
            }
            if (id === 'settings') {
              void router.navigateByUrl('/administration/settings');
              return true;
            }
            if (id === 'language-translation' && translationAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/administration/language-translation');
              return true;
            }
            if (id === 'system-audit' && systemAuditAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/audit-trail');
              return true;
            }
            if (id === 'system-health') {
              void router.navigateByUrl('/advanced-tools/health-check');
              return true;
            }
            if (id === 'system-api-docs') {
              void router.navigateByUrl('/advanced-tools/api-endpoints');
              return true;
            }
            if (id === 'hangfire-dashboard') {
              void router.navigateByUrl('/advanced-tools/hangfire-dashboard');
              return true;
            }
            if (id === 'tenants' && tenantReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/tenants');
              return true;
            }
            if (id === 'countries' && countryReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/geography/countries');
              return true;
            }
            if (id === 'address-types' && addressTypesAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/basic-data/address-types');
              return true;
            }
            if (id === 'districts' && districtReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/geography/districts');
              return true;
            }
            if (id === 'states' && stateReadAllowed(auth.readIdentity())) {
              void router.navigateByUrl('/super-admin/geography/states');
              return true;
            }
            if (
              id !== 'global-template-manager' ||
              !globalTemplateManagerAllowed(auth.readIdentity())
            )
              return false;
            void router.navigateByUrl('/administration/global-crystal-reports');
            return true;
          },
        };
      },
      deps: [AuthSession, LocalizationRuntime, Router, ModuleCatalogState],
    },
    FiscalContextState,
    ModuleCatalogState,
    ModuleContextState,
    { provide: SHELL_APPLICATION_COMPONENT, useValue: ModuleContextControl },
    { provide: SHELL_CONTEXT_COMPONENT, useValue: FiscalContextControl },
    {
      provide: SHELL_CONTEXT_FEEDBACK,
      useFactory: (
        state: FiscalContextState,
        locale: LocalizationRuntime,
        application: ModuleContextState,
      ) =>
        computed<ShellContextFeedback | null>(() => {
          if (application.navigationFailed())
            return {
              title: locale.translate('common.error'),
              dismiss: () => application.clearError(),
            };
          if (!state.visible()) return null;
          const error = state.error();
          if (error)
            return {
              title: locale.translate(error, 'accounting'),
              dismiss: () => state.clearError(),
            };
          return ['error', 'forbidden'].includes(state.state().kind)
            ? { title: locale.translate('fiscalYears.context.loadError', 'accounting') }
            : null;
        }),
      deps: [FiscalContextState, LocalizationRuntime, ModuleContextState],
    },
  ],
})
export class AuthenticatedApplication {}
const permissionGuard =
  (permission: string): CanActivateFn =>
  () =>
    inject(AuthSession).readIdentity()?.permissions.includes(permission) ?? false;

const workspaceRoutes: Routes = shellRoutes.map((route) => ({
  ...route,
  children: [
    ...(route.children ?? []),
    {
      path: 'profile',
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/account-profile/public-api').then(
          (module) => module.AccountProfilePage,
        ),
    },
    {
      path: 'change-password',
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill', accountTab: 'password' },
      loadComponent: () =>
        import('../../platform/account-profile/public-api').then(
          (module) => module.AccountProfilePage,
        ),
    },
    {
      path: 'advanced-tools/health-check',
      canActivate: [permissionGuard('SystemHealth:View')],
      data: { workspaceLayout: 'fill', toolKind: 'health' },
      loadComponent: () =>
        import('../../platform/advanced-tools/public-api').then(
          (module) => module.AdvancedToolPage,
        ),
    },
    {
      path: 'advanced-tools/api-endpoints',
      canActivate: [permissionGuard('SystemApiDocs:View')],
      data: { workspaceLayout: 'fill', toolKind: 'swagger' },
      loadComponent: () =>
        import('../../platform/advanced-tools/public-api').then(
          (module) => module.AdvancedToolPage,
        ),
    },
    {
      path: 'advanced-tools/hangfire-dashboard',
      canActivate: [permissionGuard('Hangfire:View')],
      data: { workspaceLayout: 'fill', toolKind: 'hangfire' },
      loadComponent: () =>
        import('../../platform/advanced-tools/public-api').then(
          (module) => module.AdvancedToolPage,
        ),
    },
    {
      path: 'administration/users',
      canActivate: [usersGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/users/public-api').then((module) => module.UsersPage),
    },
    {
      path: 'administration/invitations',
      canActivate: [invitationsGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/invitations/public-api').then((module) => module.InvitationsPage),
    },
    {
      path: 'administration/roles',
      canActivate: [rolesGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/roles/public-api').then((module) => module.RolesPage),
    },
    {
      path: 'administration/manage-role-permissions/:id',
      canActivate: [companyAuthorizationGuard(roleGrants.viewPermissions)],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill', permissionKind: 'role' },
      loadComponent: () =>
        import('../../platform/roles/public-api').then((module) => module.PermissionsPage),
    },
    {
      path: 'administration/manage-user-permissions/:id',
      canActivate: [companyAuthorizationGuard(roleGrants.viewUserPermissions)],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill', permissionKind: 'user' },
      loadComponent: () =>
        import('../../platform/roles/public-api').then((module) => module.PermissionsPage),
    },
    {
      path: 'files',
      canActivate: [fileManagerGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/file-manager/public-api').then((module) => module.FileManagerPage),
    },
    {
      path: 'basic-data/address-types',
      canActivate: [addressTypesGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/reference-data/geographical-information/address-types/public-api').then(
          (module) => module.AddressTypesPage,
        ),
    },
    {
      path: 'administration/branches',
      canActivate: [branchesGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/branches/public-api').then((module) => module.BranchesPage),
    },
    {
      path: 'appointments',
      canActivate: [appointmentsGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/crm/appointments/public-api').then(
          (module) => module.AppointmentsPage,
        ),
    },
    {
      path: 'apps/crm/appointments',
      redirectTo: 'appointments',
      pathMatch: 'full',
    },
    {
      path: 'basic-data/organizational-structure',
      canActivate: [orgStructureGuard],
      loadComponent: () =>
        import('../../modules/hr/organizational-structure/public-api').then(
          (module) => module.OrgStructureHubPage,
        ),
    },
    ...(
      [
        'departments',
        'divisions',
        'job-levels',
        'job-titles',
        'job-descriptions',
        'positions',
      ] as const
    ).map((resource) => ({
      path: `basic-data/organizational-structure/${resource}`,
      canActivate: [orgStructureGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { resource, workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/organizational-structure/public-api').then(
          (module) => module.OrgStructurePage,
        ),
    })),
    {
      path: 'apps/hr/basic-data',
      redirectTo: 'basic-data/organizational-structure',
      pathMatch: 'full',
    },
    {
      path: 'attendance-devices',
      canActivate: [attendanceDevicesGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/attendance-devices/public-api').then(
          (module) => module.AttendanceDevicesPage,
        ),
    },
    ...(['users', 'punches', 'pull-runs'] as const).map((kind) => ({
      path: `attendance-devices/${kind}`,
      canActivate: [attendanceRawGuard],
      data: { kind, workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/attendance-devices/public-api').then(
          (module) => module.AttendanceRawPage,
        ),
    })),
    {
      path: 'apps/hr/attendance',
      redirectTo: 'attendance-devices',
      pathMatch: 'full',
    },
    {
      path: 'workforce-planning',
      canActivate: [workforceHubGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.WorkforcePlanningHubPage,
        ),
    },
    {
      path: 'workforce-planning/plans',
      canActivate: [workforcePlansGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.WorkforcePlansPage,
        ),
    },
    {
      path: 'workforce-planning/budgets',
      canActivate: [workforceBudgetsGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.WorkforceBudgetsPage,
        ),
    },
    {
      path: 'workforce-planning/position-envelopes',
      canActivate: [positionEnvelopesGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.PositionEnvelopesPage,
        ),
    },
    {
      path: 'workforce-planning/envelope-amendments',
      canActivate: [envelopeAmendmentsGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.EnvelopeAmendmentsPage,
        ),
    },
    {
      path: 'workforce-planning/staffing-requests',
      canActivate: [staffingRequestsGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.StaffingRequestsPage,
        ),
    },
    {
      path: 'workforce-planning/trace',
      canActivate: [workforceTraceGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/workforce-planning/public-api').then(
          (module) => module.WorkforceTracePage,
        ),
    },
    {
      path: 'apps/hr/workforce',
      redirectTo: 'workforce-planning',
      pathMatch: 'full',
    },
    {
      path: 'recruitment',
      canActivate: [recruitmentGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/hr/recruitment/public-api').then((module) => module.RecruitmentPage),
    },
    {
      path: 'apps/hr/recruitment',
      redirectTo: 'recruitment',
      pathMatch: 'full',
    },
    {
      path: 'finance/ledger-setup',
      canActivate: [ledgerSetupHubGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.LedgerSetupHubPage,
        ),
    },
    {
      path: 'finance/ledger-setup/company-settings',
      canActivate: [accountingSettingsGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.CompanySettingsPage,
        ),
    },
    {
      path: 'finance/ledger-setup/accounts',
      canActivate: [accountsGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.AccountsPage,
        ),
    },
    {
      path: 'finance/ledger-setup/account-determination',
      canActivate: [accountDeterminationGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.AccountDeterminationPage,
        ),
    },
    {
      path: 'finance/ledger-setup/fiscal-years',
      canActivate: [fiscalYearsGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.FiscalYearsPage,
        ),
    },
    {
      path: 'finance/ledger-setup/cost-centers',
      canActivate: [costCentersGuard],
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.CostCentersPage,
        ),
    },
    {
      path: 'finance/ledger-setup/currencies',
      canActivate: [currenciesGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.CurrenciesPage,
        ),
    },
    {
      path: 'finance/ledger-setup/account-types',
      canActivate: [accountTypesGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/accounting/ledger-setup/public-api').then(
          (module) => module.AccountTypesPage,
        ),
    },
    {
      path: 'apps/acc/ledger-setup',
      redirectTo: 'finance/ledger-setup',
      pathMatch: 'full',
    },
    {
      path: 'administration/email-templates',
      canActivate: [emailTemplatesGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/email-templates/public-api').then(
          (module) => module.EmailTemplatesPage,
        ),
    },
    {
      path: 'administration/message-logs',
      canActivate: [messageLogsGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/message-logs/public-api').then((module) => module.MessageLogsPage),
    },
    {
      path: 'administration/settings',
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../platform/settings/public-api').then((module) => module.SettingsPage),
    },
    {
      path: 'super-admin/ui-texts',
      pathMatch: 'full',
      redirectTo: '/administration/language-translation',
    },
    {
      path: 'administration/language-translation',
      data: { workspaceLayout: 'fill' },
      canActivate: [languageTranslationGuard],
      loadComponent: () =>
        import('../../platform/language-translation/public-api').then(
          (module) => module.LanguageTranslationPage,
        ),
    },
    {
      path: 'advanced-tools/error-logs',
      providers: [{ provide: ERROR_LOG_SCOPE, useValue: 'company' }, SystemErrorLogService],
      data: { workspaceLayout: 'fill' },
      canActivate: [companyErrorLogsGuard],
      loadComponent: () =>
        import('../../platform/system-error-logs/public-api').then(
          (module) => module.SystemErrorLogsPage,
        ),
    },
    {
      path: 'advanced-tools/audit-trail',
      providers: [{ provide: AUDIT_SCOPE, useValue: 'company' }, SystemAuditService],
      data: { workspaceLayout: 'fill' },
      canActivate: [companyAuditGuard],
      loadComponent: () =>
        import('../../platform/system-audit/public-api').then((module) => module.SystemAuditPage),
    },
    {
      path: 'super-admin/error-logs',
      providers: [
        {
          provide: SYSTEM_ERROR_LOG_REPORT,
          useValue: {
            component: GlobalReportView,
            headerActions: (component: unknown) =>
              component instanceof GlobalReportView ? component.headerActions() : null,
            allowed: (actor: ReturnType<AuthSession['readIdentity']>) =>
              globalReportAllowed(actor, 'system-error-logs'),
          },
        },
      ],
      data: { workspaceLayout: 'fill' },
      canActivate: [systemErrorLogsGuard],
      loadComponent: () =>
        import('../../platform/system-error-logs/public-api').then(
          (module) => module.SystemErrorLogsPage,
        ),
    },
    {
      path: 'super-admin/error-log-settings',
      data: { workspaceLayout: 'fill' },
      canActivate: [errorLogSettingsGuard],
      canDeactivate: [unsavedNavigationGuard],
      loadComponent: () =>
        import('../../platform/system-error-logs/public-api').then(
          (module) => module.ErrorLogSettingsPage,
        ),
    },
    {
      path: 'super-admin/tenant-admins',
      data: { workspaceLayout: 'fill' },
      canActivate: [tenantAdminsGuard],
      canDeactivate: [unsavedNavigationGuard],
      loadComponent: () =>
        import('../../platform/tenant-admins/public-api').then((module) => module.TenantAdminsPage),
    },
    {
      path: 'super-admin/tenants/administrators',
      pathMatch: 'full',
      redirectTo: 'super-admin/tenant-admins',
    },
    {
      path: 'super-admin/tenants/new',
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      canActivate: [tenantCreateRouteGuard],
      canDeactivate: [unsavedNavigationGuard],
      loadComponent: () =>
        import('../../platform/tenants/management/public-api').then(
          (module) => module.TenantEditorPage,
        ),
    },
    {
      path: 'super-admin/tenants/:id/edit',
      data: { workspaceLayout: 'fill', workspaceDensity: 'compact' },
      canActivate: [tenantCreateRouteGuard],
      canDeactivate: [unsavedNavigationGuard],
      loadComponent: () =>
        import('../../platform/tenants/management/public-api').then(
          (module) => module.TenantEditorPage,
        ),
    },
    {
      path: 'super-admin/tenants',
      data: { workspaceLayout: 'fill' },
      canActivate: [tenantRouteGuard],
      canDeactivate: [unsavedNavigationGuard],
      loadComponent: () =>
        import('../../platform/tenants/management/public-api').then(
          (module) => module.TenantManagementPage,
        ),
    },
    {
      path: 'super-admin/audit-trail',
      data: { workspaceLayout: 'fill' },
      canActivate: [systemAuditGuard],
      loadComponent: () =>
        import('../../platform/system-audit/public-api').then((module) => module.SystemAuditPage),
    },
    {
      path: 'super-admin/geography/countries',
      data: { workspaceLayout: 'fill' },
      canActivate: [countryRouteGuard],
      loadComponent: () =>
        import('../../modules/reference-data/public-api').then(
          (module) => module.CountriesReadPage,
        ),
    },
    {
      path: 'super-admin/geography/districts',
      data: { workspaceLayout: 'fill' },
      canActivate: [districtRouteGuard],
      loadComponent: () =>
        import('../../modules/reference-data/geographical-information/districts/public-api').then(
          (module) => module.DistrictsPage,
        ),
    },
    {
      path: 'reports/global',
      data: { workspaceLayout: 'fill' },
      canActivate: [globalReportConsumerGuard],
      loadComponent: () =>
        import('../../modules/reporting/public-api').then((module) => module.GlobalReportsPage),
    },
    {
      path: 'super-admin/geography/states',
      data: { workspaceLayout: 'fill' },
      canActivate: [stateRouteGuard],
      loadComponent: () =>
        import('../../modules/reference-data/geographical-information/states/public-api').then(
          (module) => module.StatesPage,
        ),
    },
    {
      path: 'administration/global-crystal-reports',
      data: { workspaceLayout: 'fill' },
      canActivate: [globalTemplateManagerGuard],
      loadComponent: () =>
        import('../../modules/reporting/public-api').then((module) => module.GlobalTemplateManager),
    },
    {
      path: 'administration/crystal-reports',
      canActivate: [tenantCrystalReportManagerGuard],
      canDeactivate: [unsavedNavigationGuard],
      data: { workspaceLayout: 'fill' },
      loadComponent: () =>
        import('../../modules/reporting/tenant-reports/public-api').then(
          (module) => module.TenantCrystalReportManagerPage,
        ),
    },
    ...(isDevMode()
      ? [
          {
            path: 'dev/countries',
            pathMatch: 'full' as const,
            redirectTo: '/super-admin/geography/countries',
          },
        ]
      : []),
  ],
}));
export const authenticatedRoutes: Routes = [
  {
    path: '',
    component: AuthenticatedApplication,
    canDeactivate: [unsavedNavigationGuard],
    runGuardsAndResolvers: 'always',
    children: workspaceRoutes,
  },
];
