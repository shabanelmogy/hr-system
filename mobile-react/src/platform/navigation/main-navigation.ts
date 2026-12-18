import { ROUTES, type AppRoute } from '@/src/core/constants/routes';
import { MAIN_DRAWER_ROUTES } from '@/src/platform/auth';
import { administrationLauncherEntries } from '@/src/platform/modules/registry';
import type { AppIconName } from '@/src/shared/components';

/** One entry of the main navigation tree; a node has a route, children, or both. */
export interface MainNavigationNode {
  key: string;
  labelKey: string;
  icon: AppIconName;
  route?: AppRoute;
  children?: readonly MainNavigationNode[];
}

export interface MainNavigationAccess {
  canAccess: (route: AppRoute) => boolean;
  hasPermission: (permission: string) => boolean;
  canOpenBranches?: boolean;
}

/** Administration children follow the web-angular order; other entries keep their registry order. */
const ADMINISTRATION_ORDER: readonly AppRoute[] = [
  ROUTES.systemAuditTrail,
  ROUTES.advancedTools.auditTrail,
  ROUTES.advancedTools.healthCheck,
  ROUTES.advancedTools.apiEndpoints,
  ROUTES.advancedTools.hangfireDashboard,
  ROUTES.systemErrorLogs,
  ROUTES.advancedTools.errorLogs,
  ROUTES.settings,
  ROUTES.systemUiTexts,
];

function leaf(key: string, labelKey: string, icon: AppIconName, route: AppRoute): MainNavigationNode {
  return { key, labelKey, icon, route };
}

function basicDataGroup({ canAccess }: MainNavigationAccess): MainNavigationNode | null {
  const geography = [
    leaf('countries', 'countries.title', 'flag-outline', ROUTES.basicData.countries),
    leaf('states', 'states.title', 'location-outline', ROUTES.basicData.states),
    leaf('districts', 'districts.title', 'map-outline', ROUTES.basicData.districts),
  ].filter((node) => canAccess(node.route!));
  const children = [
    geography.length
      ? { key: 'global-geography', labelKey: 'navigation.globalGeography', icon: 'earth-outline' as const, children: geography }
      : canAccess(ROUTES.basicData.geographicalInformation)
        ? leaf('global-geography', 'navigation.globalGeography', 'earth-outline', ROUTES.basicData.geographicalInformation)
        : null,
    canAccess(ROUTES.tenantManagement)
      ? leaf('tenant-management', 'navigation.tenantManagement', 'business-outline', ROUTES.tenantManagement)
      : null,
    canAccess(ROUTES.basicData.organizationalStructure)
      ? leaf('organizational-structure', 'navigation.organizationalStructure', 'git-network-outline', ROUTES.basicData.organizationalStructure)
      : null,
  ].filter((node): node is MainNavigationNode => node !== null);
  return children.length
    ? { key: 'basic-data', labelKey: 'navigation.basicData', icon: 'server-outline', children }
    : null;
}

function administrationGroup({ canAccess, hasPermission, canOpenBranches = false }: MainNavigationAccess): MainNavigationNode | null {
  const rank = (route: AppRoute) => {
    const index = ADMINISTRATION_ORDER.indexOf(route);
    return index === -1 ? ADMINISTRATION_ORDER.length : index;
  };
  const children = administrationLauncherEntries
    .filter((entry) => (entry.route !== ROUTES.administration.branches || canOpenBranches) && canAccess(entry.route)
      && (!('requiredPermission' in entry) || hasPermission(entry.requiredPermission)))
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => rank(a.entry.route) - rank(b.entry.route) || a.index - b.index)
    .map(({ entry }) => leaf(entry.route, entry.titleKey, entry.icon, entry.route));
  return children.length
    ? { key: 'administration', labelKey: 'navigation.administration', icon: 'construct-outline', children }
    : null;
}

/**
 * Main navigation tree shared by every drawer, mirroring the web-angular sidebar:
 * Home, Basic data, the remaining workspace entries, then Administration.
 */
export function buildMainNavigation(access: MainNavigationAccess): readonly MainNavigationNode[] {
  const entries = MAIN_DRAWER_ROUTES
    .filter((definition) => !definition.hidden && definition.name !== 'basic-data' && access.canAccess(definition.path))
    .map((definition) => leaf(definition.name, definition.titleKey, definition.icon, definition.path));
  const home = entries.filter((node) => node.route === ROUTES.home);
  const others = entries.filter((node) => node.route !== ROUTES.home);
  return [
    ...home,
    ...[basicDataGroup(access)].filter((node): node is MainNavigationNode => node !== null),
    ...others,
    ...[administrationGroup(access)].filter((node): node is MainNavigationNode => node !== null),
  ];
}

export function isRouteActive(route: AppRoute | undefined, pathname: string): boolean {
  if (!route) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return route === ROUTES.home ? path === route : path === route || path.startsWith(`${route}/`);
}

export function containsActiveRoute(node: MainNavigationNode, pathname: string): boolean {
  return isRouteActive(node.route, pathname)
    || (node.children ?? []).some((child) => containsActiveRoute(child, pathname));
}
