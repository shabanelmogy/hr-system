import { administrationLauncherEntries } from '@/src/platform/modules/registry';
import { ROUTES } from '@/src/core/constants/routes';
import { PlatformNavigationLinks } from './PlatformNavigationLinks';

export const administrationLinks = administrationLauncherEntries.filter(
  (entry) => entry.route !== ROUTES.administration.branches,
);

export function AdministrationLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <PlatformNavigationLinks titleKey="navigation.administration" links={administrationLinks} onNavigate={onNavigate} />;
}
