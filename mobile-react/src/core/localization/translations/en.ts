import { enEmailTemplates } from "./en-email-templates";
import { enMessageLogs } from './en-message-logs';
import { enCompanyLocalizations } from './en-company-localizations';
import { enErrorLogs } from './en-error-logs';
import { enRecruitment } from './en-recruitment';
import { enCommon } from './en-common';
import { enNavigationSettings } from './en-navigation-settings';
import { enAdministrationTenants } from './en-administration-tenants';
import { enAuthProfileOnboarding } from './en-auth-profile-onboarding';
import { enPlatformToolsNotifications } from './en-platform-tools-notifications';
import { enBasicData } from './en-basic-data';
import { enFiscalYears } from './en-fiscal-years';
import { enWorkforcePlanning } from './en-workforce-planning';
import { enModules } from './en-modules';
import { enOfflineOperations } from './en-offline-operations';
import { enCurrencies } from './en-currencies';
import { enLedgerSetup } from './en-ledger-setup';

export const en = {
  ...enMessageLogs,
  ...enEmailTemplates,
  ...enCompanyLocalizations,
  ...enErrorLogs,
  ...enCommon,
  ...enNavigationSettings,
  ...enAdministrationTenants,
  ...enAuthProfileOnboarding,
  ...enPlatformToolsNotifications,
  ...enBasicData,
  ...enRecruitment,
  ...enFiscalYears,
  ...enWorkforcePlanning,
  ...enModules,
  ...enOfflineOperations,
  ...enCurrencies,
  ...enLedgerSetup,
};
