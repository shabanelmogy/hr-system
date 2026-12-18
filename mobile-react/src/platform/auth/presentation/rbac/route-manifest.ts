import { ROUTES, type AppRoute } from '@/src/core/constants/routes';
import type { AppIconName } from '@/src/shared/components/icons/AppIcon';
import type { AuthorizationRequirement } from './authorization';
import { permissions, type PermissionString } from './permissions';
import { appRoles } from './roles';

export interface RoutePolicy {
  path: AppRoute;
  roles?: readonly string[];
  permissions?: readonly PermissionString[];
  anyOf?: readonly AuthorizationRequirement[];
}

export interface MainDrawerRouteDefinition {
  name:
    | '(tabs)'
    | 'apps'
    | 'profile'
    | 'notifications'
    | 'basic-data'
    | 'administration'
    | 'extras'
    | 'advanced-tools'
    | 'super-admin-dashboard'
    | 'email-templates'
    | 'message-logs'
    | 'system-ui-texts'
    | 'system-audit-trail'
    | 'system-error-logs'
    | 'error-log-settings'
    | 'tenant-management'
    | 'tenant-admin-management'
    | 'recruitment'
    | 'workforce-planning'
    | 'finance';
  path: AppRoute;
  titleKey: string;
  icon: AppIconName;
  headerShown?: boolean;
  hidden?: boolean;
}

export const BASIC_DATA_VIEW_PERMISSIONS = [
  permissions.ViewAddressTypes,
  permissions.ViewCompanyGeographicScope,
  permissions.ViewOrganizationalStructure,
] as const;

/**
 * Canonical access manifest. More-specific routes must precede their parents.
 * Route adapters and navigation both consume these paths through canAccessRoute.
 */
export const routePolicies: readonly RoutePolicy[] = [
  { path: ROUTES.superAdminDashboard, roles: [appRoles.superAdmin] },
  {path:ROUTES.systemUiTexts,roles:[appRoles.superAdmin],permissions:[permissions.ViewSystemUiTexts]},
  { path: ROUTES.systemAuditTrail, roles: [appRoles.superAdmin], permissions: [permissions.ViewSystemAuditTrail] },
  { path: ROUTES.systemErrorLogs, roles: [appRoles.superAdmin], permissions: [permissions.ViewSystemErrorLogs] },
  { path: ROUTES.errorLogSettings, roles: [appRoles.superAdmin], permissions: [permissions.ViewErrorLogSettings] },
  { path: ROUTES.tenantManagement, roles: [appRoles.superAdmin] },
  { path: ROUTES.tenantAdminManagement, roles: [appRoles.superAdmin] },
  {
    path: ROUTES.administration.rolePermissionsRoot,
    permissions: [permissions.ViewRolePermissions],
  },
  {
    path: ROUTES.administration.offlineOperations,
    permissions: [permissions.ViewOfflineOperations],
  },
  { path: ROUTES.administration.roles, permissions: [permissions.ViewRoles] },
  { path: ROUTES.administration.branches, permissions: [permissions.ViewBranches] },
  { path: ROUTES.emailTemplates, permissions: [permissions.ViewCompanyEmailTemplates] },
  { path: ROUTES.messageLogs, permissions: [permissions.ViewMessageLogs] },
  { path: ROUTES.administration.companyLocalizations, permissions: [permissions.ViewCompanyLocalizations] },
  {
    path: ROUTES.administration.invitations,
    permissions: [permissions.ViewUserInvitations],
  },
  {
    path: ROUTES.administration.root,
    anyOf: [
      { permissions: [permissions.ViewUsers] },
      { permissions: [permissions.ViewRoles] },
      { permissions: [permissions.ViewUserInvitations] },
      { permissions: [permissions.ViewOfflineOperations] },
      { permissions: [permissions.ViewCompanyLocalizations] },
    ],
  },
  // Countries, States, and Districts are platform-managed reference data.
  // Tenant administrators select their operating countries through the separate
  // company geographic-scope workflow; they never manage this catalog directly.
  { path: ROUTES.basicData.countries, roles: [appRoles.superAdmin], permissions: [permissions.ViewCountries] },
  { path: ROUTES.basicData.states, roles: [appRoles.superAdmin], permissions: [permissions.ViewStates] },
  { path: ROUTES.basicData.districts, roles: [appRoles.superAdmin], permissions: [permissions.ViewDistricts] },
  { path: ROUTES.basicData.addressTypes, permissions: [permissions.ViewAddressTypes] },
  {
    path: ROUTES.basicData.companyGeographicScope,
    permissions: [permissions.ViewCompanyGeographicScope],
  },
  {
    path: ROUTES.basicData.organizationalStructureManagement,
    permissions: [permissions.ViewOrganizationalStructure],
  },
  { path: ROUTES.basicData.organizationalStructureBranches, permissions: [permissions.ViewBranches] },
  { path: ROUTES.basicData.organizationalStructureCostCenters, permissions: [permissions.ViewCostCenters] },
  ...[
    ROUTES.basicData.organizationalStructureDepartments,
    ROUTES.basicData.organizationalStructureDivisions,
    ROUTES.basicData.organizationalStructureJobTitles,
    ROUTES.basicData.organizationalStructureJobLevels,
    ROUTES.basicData.organizationalStructurePositions,
    ROUTES.basicData.organizationalStructureJobDescriptions,
  ].map((path) => ({ path, permissions: [permissions.ViewOrganizationalStructure] as const })),
  {
    path: ROUTES.basicData.geographicalInformation,
    anyOf: [
      { roles: [appRoles.superAdmin] },
      { permissions: [permissions.ViewAddressTypes] },
    ],
  },
  {
    path: ROUTES.basicData.organizationalStructure,
    anyOf: [
      { permissions: [permissions.ViewCompanyGeographicScope] },
      { permissions: [permissions.ViewOrganizationalStructure] },
    ],
  },
  {
    path: ROUTES.basicData.root,
    anyOf: [
      { permissions: BASIC_DATA_VIEW_PERMISSIONS },
      { roles: [appRoles.superAdmin] },
    ],
  },
  { path: ROUTES.extras.files, roles: [appRoles.admin] },
  { path: ROUTES.extras.appointments, permissions: [permissions.ViewAppointments] },
  {
    path: ROUTES.extras.root,
    anyOf: [
      { roles: [appRoles.admin] },
      { permissions: [permissions.ViewUsers] },
      { permissions: [permissions.ViewAppointments] },
    ],
  },
  { path: ROUTES.advancedTools.auditTrail, permissions: [permissions.ViewAuditTrail] },
  { path: ROUTES.advancedTools.errorLogs, permissions: [permissions.ViewErrorLogs] },
  { path: ROUTES.advancedTools.localizationApi, permissions: [permissions.ViewLocalizations] },
  { path: ROUTES.advancedTools.healthCheck, anyOf: [{ roles: [appRoles.admin] }, { roles: [appRoles.superAdmin], permissions: [permissions.ViewSystemHealth] }] },
  { path: ROUTES.advancedTools.apiEndpoints, anyOf: [{ roles: [appRoles.admin] }, { roles: [appRoles.superAdmin], permissions: [permissions.ViewSystemApiDocs] }] },
  {
    path: ROUTES.advancedTools.hangfireDashboard,
    permissions: [permissions.ViewHangfireDashboard],
  },
  {
    path: ROUTES.advancedTools.root,
    anyOf: [
      { permissions: [permissions.ViewAuditTrail] },
      { permissions: [permissions.ViewErrorLogs] },
      { permissions: [permissions.ViewLocalizations] },
      { roles: [appRoles.admin] },
      { permissions: [permissions.ViewHangfireDashboard] },
    ],
  },
  { path: ROUTES.recruitment.root, permissions: [permissions.ViewRecruitment] },
  { path: ROUTES.finance.ledgerSetup.fiscalYears, permissions: [permissions.ViewFiscalYears] },
  { path: ROUTES.finance.ledgerSetup.accountingSettings, permissions: [permissions.ViewAccountingSettings] },
  { path: ROUTES.finance.ledgerSetup.currencies, permissions: [permissions.ViewCurrencies] },
  { path: ROUTES.finance.ledgerSetup.costCenters, permissions: [permissions.ViewCostCenters] },
  { path: ROUTES.finance.ledgerSetup.accounts, permissions: [permissions.ViewAccounts] },
  { path: ROUTES.finance.ledgerSetup.hierarchyLevels, permissions: [permissions.ViewAccountHierarchyLevels] },
  {
    path: ROUTES.finance.ledgerSetup.dimensions,
    permissions: [
      permissions.ViewDimensionDefinitions,
      permissions.ViewDimensionValues,
      permissions.ViewAccountDimensionPolicies,
    ],
  },
  { path: ROUTES.finance.ledgerSetup.books, permissions: [permissions.ViewBooks] },
  { path: ROUTES.finance.ledgerSetup.journals, permissions: [permissions.ViewJournalDefinitions] },
  {
    path: ROUTES.finance.ledgerSetup.exchangeRates,
    permissions: [permissions.ViewExchangeRateTypes, permissions.ViewExchangeRates],
  },
  {
    path: ROUTES.finance.ledgerSetup.accountDetermination,
    permissions: [permissions.ViewAccountMappings, permissions.ViewPostingProfiles],
  },
  {
    path: ROUTES.finance.ledgerSetup.root,
    anyOf: [
      { permissions: [permissions.ViewFiscalYears] },
      { permissions: [permissions.ViewCurrencies] },
      { permissions: [permissions.ViewCostCenters] },
      { permissions: [permissions.ViewAccountingSettings] },
      { permissions: [permissions.ViewAccounts] },
      { permissions: [permissions.ViewAccountHierarchyLevels] },
      { permissions: [permissions.ViewDimensionDefinitions] },
      { permissions: [permissions.ViewDimensionValues] },
      { permissions: [permissions.ViewAccountDimensionPolicies] },
      { permissions: [permissions.ViewBooks] },
      { permissions: [permissions.ViewJournalDefinitions] },
      { permissions: [permissions.ViewExchangeRateTypes] },
      { permissions: [permissions.ViewExchangeRates] },
      { permissions: [permissions.ViewAccountMappings] },
      { permissions: [permissions.ViewPostingProfiles] },
    ],
  },
  {
    path: ROUTES.finance.root,
    anyOf: [
      { permissions: [permissions.ViewFiscalYears] },
      { permissions: [permissions.ViewCurrencies] },
      { permissions: [permissions.ViewCostCenters] },
      { permissions: [permissions.ViewAccountingSettings] },
      { permissions: [permissions.ViewAccounts] },
      { permissions: [permissions.ViewAccountHierarchyLevels] },
      { permissions: [permissions.ViewDimensionDefinitions] },
      { permissions: [permissions.ViewDimensionValues] },
      { permissions: [permissions.ViewAccountDimensionPolicies] },
      { permissions: [permissions.ViewBooks] },
      { permissions: [permissions.ViewJournalDefinitions] },
      { permissions: [permissions.ViewExchangeRateTypes] },
      { permissions: [permissions.ViewExchangeRates] },
      { permissions: [permissions.ViewAccountMappings] },
      { permissions: [permissions.ViewPostingProfiles] },
    ],
  },
  { path: ROUTES.workforcePlanning.plans, permissions: [permissions.ViewWorkforcePlans] },
  { path: ROUTES.workforcePlanning.budgets, permissions: [permissions.ViewWorkforceBudgets] },
  { path: ROUTES.workforcePlanning.positionEnvelopes, permissions: [permissions.ViewPositionEnvelopes] },
  { path: ROUTES.workforcePlanning.staffingRequests, permissions: [permissions.ViewStaffingRequests] },
  { path: ROUTES.workforcePlanning.envelopeAmendments, permissions: [permissions.ViewEnvelopeAmendments] },
  { path: ROUTES.workforcePlanning.trace, permissions: [permissions.ViewWorkforceTrace] },
  {
    path: ROUTES.workforcePlanning.index,
    anyOf: [
      { permissions: [permissions.ViewWorkforcePlans] },
      { permissions: [permissions.ViewWorkforceBudgets] },
      { permissions: [permissions.ViewPositionEnvelopes] },
      { permissions: [permissions.ViewStaffingRequests] },
      { permissions: [permissions.ViewEnvelopeAmendments] },
      { permissions: [permissions.ViewWorkforceTrace] },
    ],
  },
  { path: ROUTES.profile },
  { path: ROUTES.apps },
  { path: ROUTES.notifications, roles: [appRoles.admin, appRoles.user] },
  { path: ROUTES.home },
  { path: ROUTES.settings, anyOf: [
    { roles: [appRoles.admin, appRoles.superAdmin] },
    { permissions: [permissions.ViewCompanyLocalizations] },
    { permissions: [permissions.ViewOfflineOperations] },
    { permissions: [permissions.ViewCompanyGeographicScope] },
    { permissions: [permissions.ViewLocalizations] },
  ] },
  { path: ROUTES.modal },
];

export const superAdminAllowedRoutes: readonly AppRoute[] = [
  ROUTES.home,
  ROUTES.profile,
  ROUTES.settings,
  ROUTES.superAdminDashboard,
  ROUTES.systemUiTexts,
  ROUTES.systemAuditTrail,
  ROUTES.advancedTools.healthCheck,
  ROUTES.advancedTools.apiEndpoints,
  ROUTES.advancedTools.hangfireDashboard,
  ROUTES.systemErrorLogs,
  ROUTES.errorLogSettings,
  ROUTES.tenantManagement,
  ROUTES.tenantAdminManagement,
  ROUTES.basicData.root,
  ROUTES.basicData.geographicalInformation,
  ROUTES.basicData.countries,
  ROUTES.basicData.states,
  ROUTES.basicData.districts,
];

/**
 * Main drawer screens. The first entry is the screen the drawer opens after sign-in, so Home
 * leads; `hidden` entries keep their routes but are reached from the profile header, the Home
 * dashboard or the grouped Basic data menu instead of a top-level item.
 */
export const MAIN_DRAWER_ROUTES: readonly MainDrawerRouteDefinition[] = [
  {
    name: '(tabs)',
    path: ROUTES.home,
    titleKey: 'navigation.home',
    icon: 'home-outline',
  },
  {
    name: 'apps',
    path: ROUTES.apps,
    titleKey: 'modules.title',
    icon: 'apps-outline',
    headerShown: false,
  },
  {
    name: 'profile',
    path: ROUTES.profile,
    titleKey: 'navigation.profile',
    icon: 'person-circle-outline',
    hidden: true,
  },
  {
    name: 'notifications',
    path: ROUTES.notifications,
    titleKey: 'navigation.notifications',
    icon: 'notifications-outline',
  },
  {
    name: 'basic-data',
    path: ROUTES.basicData.root,
    titleKey: 'navigation.basicData',
    icon: 'server-outline',
    headerShown: false,
  },
  {
    name: 'administration',
    path: ROUTES.administration.root,
    titleKey: 'navigation.administration',
    icon: 'people-outline',
    hidden: true,
    headerShown: false,
  },
  {
    name: 'extras',
    path: ROUTES.extras.root,
    titleKey: 'navigation.extras',
    icon: 'apps-outline',
    headerShown: false,
  },
  {
    name: 'advanced-tools',
    path: ROUTES.advancedTools.root,
    titleKey: 'navigation.advancedTools',
    icon: 'construct-outline',
    hidden: true,
    headerShown: false,
  },
  {
    name: 'workforce-planning',
    path: ROUTES.workforcePlanning.index,
    titleKey: 'navigation.workforcePlanning',
    icon: 'briefcase-outline',
    headerShown: false,
  },
  {
    name: 'recruitment',
    path: ROUTES.recruitment.root,
    titleKey: 'navigation.recruitment',
    icon: 'briefcase-outline',
    headerShown: false,
  },
  {
    name: 'finance',
    path: ROUTES.finance.root,
    titleKey: 'navigation.finance',
    icon: 'calendar-outline',
    headerShown: false,
  },

  {
    name: 'super-admin-dashboard',
    path: ROUTES.superAdminDashboard,
    titleKey: 'navigation.superAdminDashboard',
    icon: 'speedometer-outline',
    hidden: true,
  },
  {name:'email-templates',path:ROUTES.emailTemplates,titleKey:'navigation.emailTemplates',icon:'mail-outline',hidden:true},
  { name: 'message-logs', path: ROUTES.messageLogs, titleKey: 'navigation.messageLogs', icon: 'mail-outline', hidden: true },
  {name:'system-ui-texts',path:ROUTES.systemUiTexts,titleKey:'navigation.systemUiTexts',icon:'language-outline',hidden:true},
  { name: 'system-audit-trail', path: ROUTES.systemAuditTrail, titleKey: 'navigation.auditTrail', icon: 'time-outline', hidden: true },
  {
    name: 'system-error-logs',
    path: ROUTES.systemErrorLogs,
    titleKey: 'navigation.systemErrorLogs',
    icon: 'alert-circle-outline',
    hidden: true,
  },
  {
    name: 'error-log-settings',
    path: ROUTES.errorLogSettings,
    titleKey: 'navigation.errorLogSettings',
    icon: 'settings-outline',
    hidden: true,
  },
  {
    name: 'tenant-management',
    path: ROUTES.tenantManagement,
    titleKey: 'navigation.tenantManagement',
    icon: 'business-outline',
    hidden: true,
  },
  {
    name: 'tenant-admin-management',
    path: ROUTES.tenantAdminManagement,
    titleKey: 'navigation.tenantAdminManagement',
    icon: 'shield-checkmark-outline',
    hidden: true,
  },
];
