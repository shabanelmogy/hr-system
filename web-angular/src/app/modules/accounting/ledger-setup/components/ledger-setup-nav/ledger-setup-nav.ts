import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ActionButton, ActionButtonGroup } from '../../../../../shared/ui/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import {
  accountingSettingsAllowed,
  accountsAllowed,
  costCentersAllowed,
  currenciesAllowed,
  fiscalYearsAllowed,
} from '../../policy.public-api';

type TabId =
  'hub' | 'company-settings' | 'accounts' | 'fiscal-years' | 'cost-centers' | 'currencies';

@Component({
  selector: 'erp-ledger-setup-nav',
  imports: [ActionButton, ActionButtonGroup],
  templateUrl: './ledger-setup-nav.html',
  styleUrl: './ledger-setup-nav.scss',
})
export class LedgerSetupNav {
  readonly active = input.required<TabId>();
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);

  readonly label = computed(() => this.locale.translate('modules.submodules.acc.ledger-setup'));

  readonly tabs = computed(() => {
    const actor = this.auth.readIdentity();
    const list: { id: TabId; label: string; href: string }[] = [
      { id: 'hub', label: this.label(), href: '/finance/ledger-setup' },
    ];
    if (accountingSettingsAllowed(actor)) {
      list.push({
        id: 'company-settings',
        label: this.locale.translate('ledgerSetup.companySettings.title', 'accounting'),
        href: '/finance/ledger-setup/company-settings',
      });
    }
    if (accountsAllowed(actor)) {
      list.push({
        id: 'accounts',
        label: this.locale.translate('ledgerSetup.accounts.title', 'accounting'),
        href: '/finance/ledger-setup/accounts',
      });
    }
    if (fiscalYearsAllowed(actor)) {
      list.push({
        id: 'fiscal-years',
        label: this.locale.translate('fiscalYears.title', 'accounting'),
        href: '/finance/ledger-setup/fiscal-years',
      });
    }
    if (costCentersAllowed(actor)) {
      list.push({
        id: 'cost-centers',
        label: this.locale.translate(
          'organizationalStructure.resources.cost-centers',
          'hr-org-structure',
        ),
        href: '/finance/ledger-setup/cost-centers',
      });
    }
    if (currenciesAllowed(actor)) {
      list.push({
        id: 'currencies',
        label: this.locale.translate('currencies.title', 'accounting'),
        href: '/finance/ledger-setup/currencies',
      });
    }
    return list;
  });

  open(href: string): void {
    void this.router.navigateByUrl(href);
  }
}
