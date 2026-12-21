import type { ModuleColorKey } from '@app/tokens';
import type { AppIconName } from '../../../shared/ui/public-api';
import type { AccessibleModule } from '../types/module-contracts';

type Area = {
  code: string;
  icon: AppIconName;
  tone: 'primary' | 'secondary' | 'info' | 'success' | 'warning';
  entryPath?: string;
};
type Definition = {
  code: string;
  color: ModuleColorKey;
  icon: AppIconName;
  areas: readonly Area[];
};
// Presentation only. Server catalog membership remains authoritative; no business route is granted here.
export const moduleDefinitions: readonly Definition[] = [
  {
    code: 'reference-data',
    color: 'referenceData',
    icon: 'globe',
    areas: [{ code: 'addresses', icon: 'category', tone: 'info' }],
  },
  {
    code: 'hr',
    color: 'hr',
    icon: 'groups',
    areas: [
      {
        code: 'basic-data',
        icon: 'dataset',
        tone: 'info',
        entryPath: '/basic-data/organizational-structure',
      },
      {
        code: 'recruitment',
        icon: 'personSearch',
        tone: 'secondary',
        entryPath: '/recruitment',
      },
      {
        code: 'workforce',
        icon: 'badge',
        tone: 'primary',
        entryPath: '/workforce-planning',
      },
      {
        code: 'attendance',
        icon: 'fingerprint',
        tone: 'warning',
        entryPath: '/attendance-devices',
      },
    ],
  },
  {
    code: 'acc',
    color: 'accounting',
    icon: 'finance',
    areas: [
      {
        code: 'ledger-setup',
        icon: 'paid',
        tone: 'primary',
        entryPath: '/finance/ledger-setup',
      },
    ],
  },
  {
    code: 'crm',
    color: 'crm',
    icon: 'handshake',
    areas: [
      { code: 'appointments', icon: 'eventNote', tone: 'secondary', entryPath: '/appointments' },
    ],
  },
  {
    code: 'reporting',
    color: 'reporting',
    icon: 'chart',
    areas: [{ code: 'analytics', icon: 'assessment', tone: 'info' }],
  },
  {
    code: 'administration',
    color: 'referenceData',
    icon: 'admin',
    areas: [
      { code: 'users', icon: 'team', tone: 'primary' },
      { code: 'invitations', icon: 'forward', tone: 'info' },
      { code: 'email-templates', icon: 'forward', tone: 'info' },
      { code: 'message-logs', icon: 'forward', tone: 'info' },
      { code: 'company-audit', icon: 'history', tone: 'info' },
      { code: 'company-error-logs', icon: 'category', tone: 'info' },
      { code: 'roles', icon: 'admin', tone: 'secondary' },
      { code: 'branches', icon: 'building', tone: 'info' },
    ],
  },
];
export function knownModules(
  serverModules: readonly AccessibleModule[],
): readonly AccessibleModule[] {
  return serverModules.flatMap((module) => {
    const definition = moduleDefinitions.find((d) => d.code === module.code);
    if (!definition) return [];
    const submodules = module.submodules.flatMap((a) => {
      const areaDef = definition.areas.find((item) => item.code === a.code);
      return areaDef ? [{ ...a, entryPath: areaDef.entryPath ?? null }] : [];
    });
    return submodules.length ? [{ ...module, submodules }] : [];
  });
}
export const modulePath = (code: string) => '/apps/' + encodeURIComponent(code);
export const areaPath = (code: string, area: string) =>
  modulePath(code) + '/' + encodeURIComponent(area);
