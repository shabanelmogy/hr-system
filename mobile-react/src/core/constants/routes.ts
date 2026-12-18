import type { Href } from 'expo-router';

export const ROUTES = {
  home: '/',
  apps: '/apps',
  module: (moduleCode: string) => `/apps/${moduleCode}` as `/apps/${string}`,
  submodule: (moduleCode: string, submoduleCode: string) =>
    `/apps/${moduleCode}/${submoduleCode}` as `/apps/${string}/${string}`,
  onboarding: '/onboarding',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  confirmEmail: '/confirm-email',
  acceptInvitation: '/accept-invitation',
  resendConfirmation: '/resend-confirmation',
  profile: '/profile',
  notifications: '/notifications',
  settings: '/settings',
  superAdminDashboard: '/super-admin-dashboard',
  emailTemplates: '/email-templates',
  messageLogs: '/message-logs',
  systemUiTexts: '/system-ui-texts',
  systemAuditTrail: '/system-audit-trail',
  systemErrorLogs: '/system-error-logs',
  errorLogSettings: '/error-log-settings',
  tenantManagement: '/tenant-management',
  tenantAdminManagement: '/tenant-admin-management',
  modal: '/modal',
  basicData: {
    root: '/basic-data',
    geographicalInformation: '/basic-data/geographical-information',
    countries: '/basic-data/geographical-information/countries',
    states: '/basic-data/geographical-information/states',
    districts: '/basic-data/geographical-information/districts',
    addressTypes: '/basic-data/geographical-information/address-types',
    organizationalStructure: '/basic-data/organizational-structure',
    organizationalStructureManagement: '/basic-data/organizational-structure/manage',
    organizationalStructureBranches: '/basic-data/organizational-structure/branches',
    organizationalStructureDepartments: '/basic-data/organizational-structure/departments',
    organizationalStructureDivisions: '/basic-data/organizational-structure/divisions',
    organizationalStructureJobTitles: '/basic-data/organizational-structure/job-titles',
    organizationalStructureJobLevels: '/basic-data/organizational-structure/job-levels',
    organizationalStructurePositions: '/basic-data/organizational-structure/positions',
    organizationalStructureJobDescriptions: '/basic-data/organizational-structure/job-descriptions',
    organizationalStructureCostCenters: '/basic-data/organizational-structure/cost-centers',
    companyGeographicScope: '/basic-data/organizational-structure/geographic-scope',
  },
  extras: {
    root: '/extras',
    files: '/extras/files',
    appointments: '/extras/appointments',
  },
  advancedTools: {
    root: '/advanced-tools',
    auditTrail: '/advanced-tools/audit-trail',
    errorLogs: '/advanced-tools/error-logs',
    localizationApi: '/advanced-tools/localization-api',
    healthCheck: '/advanced-tools/health-check',
    apiEndpoints: '/advanced-tools/api-endpoints',
    hangfireDashboard: '/advanced-tools/hangfire-dashboard',
  },
  administration: {
    root: '/administration',
    branches: '/administration/branches',
    invitations: '/administration/invitations',
    roles: '/administration/roles',
    offlineOperations: '/administration/offline-operations',
    companyLocalizations: '/administration/company-localizations',
    rolePermissionsRoot: '/administration/role-permissions',
    rolePermissions: (roleId: string) =>
      `/administration/role-permissions/${encodeURIComponent(roleId)}` as
        `/administration/role-permissions/${string}`,
  },
  recruitment: {
    root: '/recruitment',
  },
  finance: {
    root: '/finance',
    ledgerSetup: {
      root: '/finance/ledger-setup',
      fiscalYears: '/finance/ledger-setup/fiscal-years',
      accountingSettings: '/finance/ledger-setup/company-settings',
      currencies: '/finance/ledger-setup/currencies',
      costCenters: '/finance/ledger-setup/cost-centers',
      accounts: '/finance/ledger-setup/accounts',
      hierarchyLevels: '/finance/ledger-setup/hierarchy-levels',
      dimensions: '/finance/ledger-setup/dimensions',
      books: '/finance/ledger-setup/books',
      journals: '/finance/ledger-setup/journals',
      exchangeRates: '/finance/ledger-setup/exchange-rates',
      accountDetermination: '/finance/ledger-setup/account-determination',
    },
  },
  workforcePlanning: {
    index: '/workforce-planning',
    plans: '/workforce-planning/plans',
    budgets: '/workforce-planning/budgets',
    positionEnvelopes: '/workforce-planning/position-envelopes',
    staffingRequests: '/workforce-planning/staffing-requests',
    envelopeAmendments: '/workforce-planning/envelope-amendments',
    trace: '/workforce-planning/trace',
  },
} as const;

export type AppRoute =
  | typeof ROUTES.home
  | typeof ROUTES.apps
  | ReturnType<typeof ROUTES.module>
  | ReturnType<typeof ROUTES.submodule>
  | typeof ROUTES.onboarding
  | typeof ROUTES.login
  | typeof ROUTES.register
  | typeof ROUTES.forgotPassword
  | typeof ROUTES.resetPassword
  | typeof ROUTES.confirmEmail
  | typeof ROUTES.acceptInvitation
  | typeof ROUTES.resendConfirmation
  | typeof ROUTES.profile
  | typeof ROUTES.notifications
  | typeof ROUTES.settings
  | typeof ROUTES.superAdminDashboard
  | typeof ROUTES.emailTemplates
  | typeof ROUTES.messageLogs
  | typeof ROUTES.systemUiTexts
  | typeof ROUTES.systemAuditTrail
  | typeof ROUTES.systemErrorLogs
  | typeof ROUTES.errorLogSettings
  | typeof ROUTES.tenantManagement
  | typeof ROUTES.tenantAdminManagement
  | typeof ROUTES.modal
  | (typeof ROUTES.basicData)[keyof typeof ROUTES.basicData]
  | (typeof ROUTES.extras)[keyof typeof ROUTES.extras]
  | (typeof ROUTES.advancedTools)[keyof typeof ROUTES.advancedTools]
  | typeof ROUTES.administration.root
  | typeof ROUTES.administration.invitations
  | typeof ROUTES.administration.roles
  | typeof ROUTES.administration.branches
  | typeof ROUTES.administration.offlineOperations
  | typeof ROUTES.administration.companyLocalizations
  | typeof ROUTES.administration.rolePermissionsRoot
  | ReturnType<typeof ROUTES.administration.rolePermissions>
  | typeof ROUTES.recruitment.root
  | (typeof ROUTES.workforcePlanning)[keyof typeof ROUTES.workforcePlanning]
  | typeof ROUTES.finance.root
  | (typeof ROUTES.finance.ledgerSetup)[keyof typeof ROUTES.finance.ledgerSetup];

// Expo regenerates typed route declarations after route files change.
export const asHref = (route: AppRoute): Href => route as Href;
