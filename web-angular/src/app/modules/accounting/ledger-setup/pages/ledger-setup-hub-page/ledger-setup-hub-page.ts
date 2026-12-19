import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { contrastRatio } from '@app/tokens';
import {
  LauncherGrid,
  PageHeader,
  type AppIconName,
  type LauncherItem,
} from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { ThemeService } from '../../../../../../theme/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  accountingSettingsAllowed,
  accountsAllowed,
  costCentersAllowed,
  currenciesAllowed,
  fiscalYearsAllowed,
} from '../../policy.public-api';
import { LedgerSetupNav } from '../../components/ledger-setup-nav/ledger-setup-nav';

@Component({
  selector: 'erp-ledger-setup-hub-page',
  imports: [LauncherGrid, LedgerSetupNav, PageHeader, UiTextPipe],
  templateUrl: './ledger-setup-hub-page.html',
  styleUrl: './ledger-setup-hub-page.scss',
})
export class LedgerSetupHubPage {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly theme = inject(ThemeService);

  readonly items = computed<readonly LauncherItem[]>(() => {
    const actor = this.auth.readIdentity();
    const accent = this.theme.theme().modules.accounting;
    const contrast =
      contrastRatio(accent, '#FFFFFF') >= contrastRatio(accent, '#000000') ? '#FFFFFF' : '#000000';
    const entries: {
      id: string;
      label: string;
      href: string;
      icon: AppIconName;
      eyebrow: string;
      allowed: boolean;
    }[] = [
      {
        id: 'company-settings',
        label: this.locale.translate('ledgerSetup.companySettings.title', 'accounting'),
        href: '/finance/ledger-setup/company-settings',
        icon: 'settings',
        eyebrow: 'accounting',
        allowed: accountingSettingsAllowed(actor),
      },
      {
        id: 'accounts',
        label: this.locale.translate('ledgerSetup.accounts.title', 'accounting'),
        href: '/finance/ledger-setup/accounts',
        icon: 'dataset',
        eyebrow: 'accounting',
        allowed: accountsAllowed(actor),
      },
      {
        id: 'fiscal-years',
        label: this.locale.translate('fiscalYears.title', 'accounting'),
        href: '/finance/ledger-setup/fiscal-years',
        icon: 'eventNote',
        eyebrow: 'accounting',
        allowed: fiscalYearsAllowed(actor),
      },
      {
        id: 'cost-centers',
        label: this.locale.translate(
          'organizationalStructure.resources.cost-centers',
          'hr-org-structure',
        ),
        href: '/finance/ledger-setup/cost-centers',
        icon: 'category',
        eyebrow: 'accounting',
        allowed: costCentersAllowed(actor),
      },
      {
        id: 'currencies',
        label: this.locale.translate('currencies.title', 'accounting'),
        href: '/finance/ledger-setup/currencies',
        icon: 'paid',
        eyebrow: 'accounting',
        allowed: currenciesAllowed(actor),
      },
    ];
    return entries
      .filter((entry) => entry.allowed)
      .map((entry) => ({
        id: entry.id,
        label: entry.label,
        href: entry.href,
        icon: entry.icon,
        accent,
        contrast,
        eyebrow: entry.eyebrow,
      }));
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
