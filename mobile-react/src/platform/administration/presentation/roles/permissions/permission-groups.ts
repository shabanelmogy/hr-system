import type { TFunction } from 'i18next';

import type { RoleClaim } from '../../../domain/models/administration';
import { getModuleLabel } from '@/src/core/localization/module-labels';

export interface IndexedRoleClaim {
  action: string;
  claim: RoleClaim;
  index: number;
}

export interface PermissionGroup {
  claims: IndexedRoleClaim[];
  moduleCode: string;
  screen: string;
}

export interface PermissionBusinessModuleSummary {
  code: string;
  permissionCount: number;
  screenCount: number;
  selectedCount: number;
}

const screenTranslationKeys: Record<string, string> = {
  AccountDimensionPolicies: 'accountDimensionPolicies',
  AccountHierarchyLevels: 'accountHierarchyLevels',
  AccountingSettings: 'accountingSettings',
  AccountMappings: 'accountMappings',
  Accounts: 'accounts',
  Addresses: 'addresses',
  AddressTypes: 'addressTypes',
  Analytics: 'analytics',
  ApiKeys: 'apiKeys',
  Appointments: 'appointments',
  AttendanceAgents: 'attendanceAgents',
  AttendanceDevices: 'attendanceDevices',
  AuditTrail: 'auditTrail',
  ErrorLogs: 'errorLogs',
  SystemErrorLogs: 'systemErrorLogs',
  ErrorLogSettings: 'errorLogSettings',
  Backups: 'backups',
  Books: 'books',
  Branches: 'branches',
  Candidates: 'candidates',
  Categories: 'categories',
  CompanyGeographicScope: 'companyGeographicScope',
  ContactsParties: 'contactsParties',
  CostCenters: 'costCenters',
  Countries: 'countries',
  CrystalReportAccess: 'crystalReportAccess',
  CrystalReports: 'crystalReports',
  Currencies: 'currencies',
  DatabaseViews: 'databaseViews',
  DimensionDefinitions: 'dimensionDefinitions',
  DimensionValues: 'dimensionValues',
  Districts: 'districts',
  EmploymentApplications: 'employmentApplications',
  EnvelopeAmendments: 'envelopeAmendments',
  ExchangeRates: 'exchangeRates',
  ExchangeRateTypes: 'exchangeRateTypes',
  FiscalYears: 'fiscalYears',
  GlobalCrystalReports: 'globalCrystalReports',
  Hangfire: 'hangfire',
  Interviews: 'interviews',
  Invoices: 'invoices',
  JobOffers: 'jobOffers',
  JobOpenings: 'jobOpenings',
  JobPostings: 'jobPostings',
  JobRequisitions: 'jobRequisitions',
  JournalDefinitions: 'journalDefinitions',
  Localizations: 'localizations',
  OfflineOperations: 'offlineOperations',
  OrganizationalStructure: 'organizationalStructure',
  PositionEnvelopes: 'positionEnvelopes',
  PostingProfiles: 'postingProfiles',
  Recruitment: 'recruitment',
  RecruitmentSettings: 'recruitmentSettings',
  ReportsCategories: 'reportsCategories',
  ReportTemplates: 'reportTemplates',
  RolePermissions: 'rolePermissions',
  Roles: 'roles',
  StaffingRequests: 'staffingRequests',
  States: 'states',
  SubCategories: 'subCategories',
  UserInvitations: 'userInvitations',
  UserBranchAccess: 'userBranchAccess',
  Users: 'users',
  WorkforceBudgets: 'workforceBudgets',
  WorkforcePlanning: 'workforcePlanning',
  WorkforcePlans: 'workforcePlans',
  KanbanBoards: 'kanbanBoards',
  KanbanColumns: 'kanbanColumns',
  KanbanCards: 'kanbanCards',
  KanbanCardAssignees: 'kanbanCardAssignees',
  KanbanCardAttachments: 'kanbanCardAttachments',
  BoardTaskAttachments: 'boardTaskAttachments',
  KanbanCardComments: 'kanbanCardComments',
  BoardTaskComments: 'boardTaskComments',
  KanbanLabels: 'kanbanLabels',
  KanbanBoardMembers: 'kanbanBoardMembers',
  ChatUsers: 'chatUsers',
  Conversations: 'conversations',
  Messages: 'messages',
  Chat: 'chat',
};

const actionTranslationKeys: Record<string, string> = {
  Approve: 'approve',
  ApproveJobDescriptions: 'approveJobDescriptions',
  Archive: 'archive',
  BeginClosing: 'beginClosing',
  Cancel: 'cancel',
  Close: 'close',
  Complete: 'complete',
  Create: 'create',
  Delete: 'delete',
  Detect: 'detect',
  Download: 'download',
  Edit: 'edit',
  EditCredentials: 'editCredentials',
  Evaluate: 'evaluate',
  Export: 'export',
  GenerateQrCode: 'generateQrCode',
  Hire: 'hire',
  Issue: 'issue',
  Lock: 'lock',
  Move: 'move',
  Open: 'open',
  Pause: 'pause',
  Publish: 'publish',
  PullAttendance: 'pullAttendance',
  PullUsers: 'pullUsers',
  Reject: 'reject',
  Reopen: 'reopen',
  Resend: 'resend',
  ResetPassword: 'resetPassword',
  Resolve: 'resolve',
  Respond: 'respond',
  Restore: 'restore',
  Review: 'review',
  Revoke: 'revoke',
  Schedule: 'schedule',
  SetCurrent: 'setCurrent',
  SetStatus: 'setStatus',
  Submit: 'submit',
  Test: 'test',
  Unlock: 'unlock',
  Unpublish: 'unpublish',
  Upload: 'upload',
  View: 'view',
  ViewDashboard: 'viewDashboard',
  ViewFinancials: 'viewFinancials',
  ViewRaw: 'viewRaw',
  ViewTrace: 'viewTrace',
  Withdraw: 'withdraw',
  Access: 'access',
  Moderate: 'moderate',
  ViewAnalytics: 'viewAnalytics',
};

const preferredActionOrder = [
  'View',
  'Create',
  'Edit',
  'SetCurrent',
  'Approve',
  'Submit',
  'Review',
  'Archive',
  'Restore',
  'Delete',
] as const;

export function groupRoleClaims(claims: readonly RoleClaim[]): PermissionGroup[] {
  const groups = new Map<string, {
    moduleCode: string;
    screen: string;
    claims: IndexedRoleClaim[];
  }>();

  claims.forEach((claim, index) => {
    const separatorIndex = claim.displayValue.indexOf(':');
    const screen = separatorIndex > 0
      ? claim.displayValue.slice(0, separatorIndex)
      : claim.displayValue;
    const action = separatorIndex > 0
      ? claim.displayValue.slice(separatorIndex + 1)
      : claim.displayValue;
    const normalizedKey = `${claim.moduleCode.toLocaleLowerCase()}::${screen.toLocaleLowerCase()}`;
    const current = groups.get(normalizedKey) ?? {
      moduleCode: claim.moduleCode,
      screen,
      claims: [],
    };
    current.claims.push({ action, claim, index });
    groups.set(normalizedKey, current);
  });

  return [...groups.entries()]
    .map(([, group]) => ({
      moduleCode: group.moduleCode,
      screen: group.screen,
      claims: [...group.claims].sort((left, right) => comparePermissionActions(
        left.action,
        right.action,
      )),
    }))
    .sort((left, right) => left.screen.localeCompare(right.screen));
}

export function summarizePermissionBusinessModules(
  groups: readonly PermissionGroup[],
): PermissionBusinessModuleSummary[] {
  const modules = new Map<string, PermissionBusinessModuleSummary>();

  for (const group of groups) {
    const normalizedCode = group.moduleCode.toLocaleLowerCase();
    const current = modules.get(normalizedCode) ?? {
      code: group.moduleCode,
      permissionCount: 0,
      screenCount: 0,
      selectedCount: 0,
    };
    current.permissionCount += group.claims.length;
    current.screenCount += 1;
    current.selectedCount += group.claims.filter(({ claim }) => claim.isSelected).length;
    modules.set(normalizedCode, current);
  }

  return [...modules.values()].sort((left, right) => left.code.localeCompare(right.code));
}

export function countChangedRoleClaims(
  current: readonly RoleClaim[],
  baseline: readonly RoleClaim[],
): number {
  const baselineSelection = new Map(
    baseline.map((claim) => [claim.displayValue.toLocaleLowerCase(), claim.isSelected]),
  );

  return current.reduce((count, claim) => (
    baselineSelection.get(claim.displayValue.toLocaleLowerCase()) === claim.isSelected
      ? count
      : count + 1
  ), 0);
}

export function getPermissionScreenLabel(screen: string, t: TFunction): string {
  if (screen === 'UserPermissions') return t('userPermissions.title');
  if (screen === 'CompanyEmailTemplates') return t('emailTemplates.title');
  if (screen === 'CompanyLocalizations') return t('companyLocalizations.title');
  const key = screenTranslationKeys[screen];
  return key ? t(`roleManagement.permissionModules.${key}`) : humanize(screen);
}

export function getPermissionBusinessModuleLabel(moduleCode: string, t: TFunction): string {
  return getModuleLabel(moduleCode, t);
}

export function getPermissionActionLabel(action: string, t: TFunction): string {
  if (action === 'SetDefault') return t('companyLocalizations.setDefault');
  if (action === 'Reset') return t('roleManagement.permissionActions.reset');
  const key = actionTranslationKeys[action];
  return key ? t(`roleManagement.permissionActions.${key}`) : humanize(action);
}

function humanize(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function comparePermissionActions(left: string, right: string): number {
  const leftIndex = preferredActionOrder.findIndex(
    (action) => action.toLocaleLowerCase() === left.toLocaleLowerCase(),
  );
  const rightIndex = preferredActionOrder.findIndex(
    (action) => action.toLocaleLowerCase() === right.toLocaleLowerCase(),
  );

  if (leftIndex >= 0 && rightIndex >= 0) return leftIndex - rightIndex;
  if (leftIndex >= 0) return -1;
  if (rightIndex >= 0) return 1;
  return left.localeCompare(right);
}
