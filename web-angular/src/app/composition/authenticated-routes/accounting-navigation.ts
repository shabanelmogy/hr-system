import {
  accountDeterminationAllowed,
  accountingSettingsAllowed,
  accountsAllowed,
  costCentersAllowed,
  currenciesAllowed,
  accountTypesAllowed,
  fiscalYearsAllowed,
} from '../../modules/accounting/ledger-setup/policy.public-api';
import type { Session } from '../../platform/auth/session.public-api';
import type { NavigationEntry } from '../../shared/ui/public-api';

const accountingRoutes = {
  'accounting-company-settings': {
    path: '/finance/ledger-setup/company-settings',
    icon: 'settings' as const,
    allowed: accountingSettingsAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('ledgerSetup.companySettings.title', 'accounting'),
  },
  'accounting-accounts': {
    path: '/finance/ledger-setup/accounts',
    icon: 'dataset' as const,
    allowed: accountsAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('ledgerSetup.accounts.title', 'accounting'),
  },
  'accounting-account-determination': {
    path: '/finance/ledger-setup/account-determination',
    icon: 'layers' as const,
    allowed: accountDeterminationAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('ledgerSetup.accountDetermination.title', 'accounting'),
  },
  'accounting-fiscal-years': {
    path: '/finance/ledger-setup/fiscal-years',
    icon: 'eventNote' as const,
    allowed: fiscalYearsAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('fiscalYears.title', 'accounting'),
  },
  'accounting-cost-centers': {
    path: '/finance/ledger-setup/cost-centers',
    icon: 'category' as const,
    allowed: costCentersAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('organizationalStructure.resources.cost-centers', 'hr-org-structure'),
  },
  'accounting-account-types': {
    path: '/finance/ledger-setup/account-types',
    icon: 'category' as const,
    allowed: accountTypesAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('accountTypes.title', 'accounting'),
  },
  'accounting-currencies': {
    path: '/finance/ledger-setup/currencies',
    icon: 'paid' as const,
    allowed: currenciesAllowed,
    label: (text: (key: string, namespace?: string) => string) =>
      text('currencies.title', 'accounting'),
  },
} as const;

type AccountingNavId = keyof typeof accountingRoutes;

export function accountingNavigationEntries(
  user: Session | null,
  text: (key: string, namespace?: string) => string,
  path: string,
): readonly NavigationEntry[] {
  const children: NavigationEntry[] = [];
  for (const [id, entry] of Object.entries(accountingRoutes)) {
    if (!entry.allowed(user)) continue;
    children.push({
      id,
      label: entry.label(text),
      icon: entry.icon,
      selected: path === entry.path,
    });
  }
  return children.length
    ? [
        {
          id: 'accounting-ledger-setup',
          label: text('modules.submodules.acc.ledger-setup'),
          icon: 'finance',
          children,
        },
      ]
    : [];
}

export function resolveAccountingNavigationPath(id: string, user: Session | null): string | null {
  if (!Object.hasOwn(accountingRoutes, id)) return null;
  const entry = accountingRoutes[id as AccountingNavId];
  return entry.allowed(user) ? entry.path : null;
}
