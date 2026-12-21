import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  WorkspaceHub,
  type WorkspaceHubItem,
  type WorkspaceHubSection,
} from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { ThemeService } from '../../../../../../theme/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  accountDeterminationAllowed,
  accountingSettingsAllowed,
  accountsAllowed,
  costCentersAllowed,
  currenciesAllowed,
  accountTypesAllowed,
  fiscalYearsAllowed,
} from '../../policy.public-api';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

@Component({
  selector: 'erp-ledger-setup-hub-page',
  imports: [WorkspaceHub, UiTextPipe],
  templateUrl: './ledger-setup-hub-page.html',
  styleUrl: './ledger-setup-hub-page.scss',
})
export class LedgerSetupHubPage {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly theme = inject(ThemeService);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));

  readonly sections = computed<readonly WorkspaceHubSection[]>(() => {
    const actor = this.auth.readIdentity();
    const hub = this.copy().hub;
    const primary = this.theme.theme().modules.accounting;
    const secondary = this.theme.theme().colors.info;

    const foundation: WorkspaceHubItem[] = [];
    if (accountingSettingsAllowed(actor)) {
      foundation.push({
        id: 'company-settings',
        label: this.locale.translate('ledgerSetup.companySettings.title', 'accounting'),
        description: hub.companySettingsDesc,
        href: '/finance/ledger-setup/company-settings',
        icon: 'settings',
        accent: primary,
        badge: hub.badgeStep1,
      });
    }
    if (accountsAllowed(actor)) {
      foundation.push({
        id: 'accounts',
        label: this.locale.translate('ledgerSetup.accounts.title', 'accounting'),
        description: hub.accountsDesc,
        href: '/finance/ledger-setup/accounts',
        icon: 'dataset',
        accent: primary,
        badge: hub.badgeStep2,
      });
    }
    if (accountDeterminationAllowed(actor)) {
      foundation.push({
        id: 'account-determination',
        label: this.locale.translate('ledgerSetup.accountDetermination.title', 'accounting'),
        description: hub.accountDeterminationDesc,
        href: '/finance/ledger-setup/account-determination',
        icon: 'layers',
        accent: primary,
        badge: hub.badgeStep3,
      });
    }
    if (fiscalYearsAllowed(actor)) {
      foundation.push({
        id: 'fiscal-years',
        label: this.locale.translate('fiscalYears.title', 'accounting'),
        description: hub.fiscalYearsDesc,
        href: '/finance/ledger-setup/fiscal-years',
        icon: 'eventNote',
        accent: primary,
        badge: hub.badgeCalendar,
      });
    }

    const masterData: WorkspaceHubItem[] = [];
    if (costCentersAllowed(actor)) {
      masterData.push({
        id: 'cost-centers',
        label: this.locale.translate(
          'organizationalStructure.resources.cost-centers',
          'hr-org-structure',
        ),
        description: hub.costCentersDesc,
        href: '/finance/ledger-setup/cost-centers',
        icon: 'category',
        accent: secondary,
        badge: hub.badgeHierarchy,
      });
    }
    if (accountTypesAllowed(actor)) {
      masterData.push({
        id: 'account-types',
        label: this.locale.translate('accountTypes.title', 'accounting'),
        description: hub.accountTypesDesc,
        href: '/finance/ledger-setup/account-types',
        icon: 'category',
        accent: secondary,
        badge: hub.badgeMasterData,
      });
    }
    if (currenciesAllowed(actor)) {
      masterData.push({
        id: 'currencies',
        label: this.locale.translate('currencies.title', 'accounting'),
        description: hub.currenciesDesc,
        href: '/finance/ledger-setup/currencies',
        icon: 'paid',
        accent: secondary,
        badge: hub.badgeMasterData,
      });
    }

    const result: WorkspaceHubSection[] = [];
    if (foundation.length > 0) {
      result.push({
        id: 'foundation',
        title: hub.foundationSection,
        description: hub.foundationDescription,
        items: foundation,
      });
    }
    if (masterData.length > 0) {
      result.push({
        id: 'master-data',
        title: hub.masterDataSection,
        description: hub.masterDataDescription,
        items: masterData,
      });
    }
    return result;
  });

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('accounting'),
      this.locale.loadNamespace('hr-org-structure'),
    ]);
  }

  back(): void {
    void this.router.navigateByUrl('/apps/acc');
  }
}
