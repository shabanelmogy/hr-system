import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthSession, type Session } from '../../../platform/auth/session.public-api';

export const accountingGrants = {
  viewFiscalYears: 'FiscalYears:View',
  createFiscalYears: 'FiscalYears:Create',
  editFiscalYears: 'FiscalYears:Edit',
  archiveFiscalYears: 'FiscalYears:Archive',
  restoreFiscalYears: 'FiscalYears:Restore',
  openFiscalYears: 'FiscalYears:Open',
  beginClosingFiscalYears: 'FiscalYears:BeginClosing',
  closeFiscalYears: 'FiscalYears:Close',
  lockFiscalYears: 'FiscalYears:Lock',
  reopenFiscalYears: 'FiscalYears:Reopen',
  setCurrentFiscalYears: 'FiscalYears:SetCurrent',
  viewCostCenters: 'CostCenters:View',
  createCostCenters: 'CostCenters:Create',
  editCostCenters: 'CostCenters:Edit',
  archiveCostCenters: 'CostCenters:Archive',
  restoreCostCenters: 'CostCenters:Restore',
  viewCurrencies: 'Currencies:View',
  createCurrencies: 'Currencies:Create',
  editCurrencies: 'Currencies:Edit',
  archiveCurrencies: 'Currencies:Archive',
  restoreCurrencies: 'Currencies:Restore',
  viewAccountTypes: 'AccountTypes:View',
  createAccountTypes: 'AccountTypes:Create',
  editAccountTypes: 'AccountTypes:Edit',
  archiveAccountTypes: 'AccountTypes:Archive',
  restoreAccountTypes: 'AccountTypes:Restore',
  viewAccountingSettings: 'AccountingSettings:View',
  editAccountingSettings: 'AccountingSettings:Edit',
  viewBooks: 'Books:View',
  viewAccounts: 'Accounts:View',
  createAccounts: 'Accounts:Create',
  editAccounts: 'Accounts:Edit',
  archiveAccounts: 'Accounts:Archive',
  restoreAccounts: 'Accounts:Restore',
  viewAccountMappings: 'AccountMappings:View',
  createAccountMappings: 'AccountMappings:Create',
  editAccountMappings: 'AccountMappings:Edit',
  viewPostingProfiles: 'PostingProfiles:View',
  createPostingProfiles: 'PostingProfiles:Create',
  editPostingProfiles: 'PostingProfiles:Edit',
  resolvePostingProfiles: 'PostingProfiles:Resolve',
} as const;

export function hasAccountingGrant(
  actor: Session | null,
  grant: (typeof accountingGrants)[keyof typeof accountingGrants],
): boolean {
  return (
    !!actor &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes(grant)
  );
}

export const fiscalYearsAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewFiscalYears);
export const costCentersAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewCostCenters);
export const currenciesAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewCurrencies);
export const accountTypesAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewAccountTypes);
export const accountingSettingsAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewAccountingSettings);
export const accountsAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewAccounts);
export const accountMappingsAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewAccountMappings);
export const postingProfilesAllowed = (actor: Session | null): boolean =>
  hasAccountingGrant(actor, accountingGrants.viewPostingProfiles);
export const accountDeterminationAllowed = (actor: Session | null): boolean =>
  accountMappingsAllowed(actor) || postingProfilesAllowed(actor);

export const ledgerSetupHubAllowed = (actor: Session | null): boolean =>
  fiscalYearsAllowed(actor) ||
  costCentersAllowed(actor) ||
  currenciesAllowed(actor) ||
  accountTypesAllowed(actor) ||
  accountingSettingsAllowed(actor) ||
  accountsAllowed(actor) ||
  accountDeterminationAllowed(actor);

const allowOrHome =
  (predicate: (actor: Session | null) => boolean): CanActivateFn =>
  () =>
    predicate(inject(AuthSession).readIdentity()) || inject(Router).parseUrl('/home');

export const ledgerSetupHubGuard = allowOrHome(ledgerSetupHubAllowed);
export const fiscalYearsGuard = allowOrHome(fiscalYearsAllowed);
export const costCentersGuard = allowOrHome(costCentersAllowed);
export const currenciesGuard = allowOrHome(currenciesAllowed);
export const accountTypesGuard = allowOrHome(accountTypesAllowed);
export const accountingSettingsGuard = allowOrHome(accountingSettingsAllowed);
export const accountsGuard = allowOrHome(accountsAllowed);
export const accountDeterminationGuard = allowOrHome(accountDeterminationAllowed);
