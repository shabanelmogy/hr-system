import { ROUTES, type AppRoute } from '@/src/core/constants/routes';
import { canAccessRoute, MAIN_DRAWER_ROUTES } from '@/src/platform/auth';
import { buildMainNavigation, containsActiveRoute, isRouteActive, type MainNavigationNode } from './main-navigation';

// The auth public index also loads native UI; the navigation rules only need these two exports.
jest.mock('@/src/platform/auth', () => ({
  MAIN_DRAWER_ROUTES: jest.requireActual('@/src/platform/auth/presentation/rbac/route-manifest').MAIN_DRAWER_ROUTES,
  canAccessRoute: jest.requireActual('@/src/platform/auth/presentation/rbac/route-access').canAccessRoute,
}));

const superAdmin = {
  roles: ['super_admin'],
  permissions: ['Countries:View', 'States:View', 'Districts:View', 'SystemAuditTrail:View', 'SystemErrorLogs:View', 'SystemUiTexts:View', 'SystemHealth:View', 'SystemApiDocs:View', 'Hangfire:View'],
};

function build(session: typeof superAdmin) {
  return buildMainNavigation({
    canAccess: (route: AppRoute) => canAccessRoute(route, session as never),
    hasPermission: (permission) => session.permissions.includes(permission),
  });
}

const keys = (nodes: readonly MainNavigationNode[]) => nodes.map((node) => node.key);
const child = (nodes: readonly MainNavigationNode[], key: string) => nodes.find((node) => node.key === key)!;

describe('main navigation', () => {
  it('opens the drawer on Home after sign-in', () => {
    expect(MAIN_DRAWER_ROUTES[0]?.path).toBe(ROUTES.home);
  });

  it('mirrors the web-angular Super Admin sidebar', () => {
    const nodes = build(superAdmin);
    expect(keys(nodes)).toEqual(['(tabs)', 'basic-data', 'administration']);
    const basicData = child(nodes, 'basic-data').children!;
    expect(keys(basicData)).toEqual(['global-geography', 'tenant-management']);
    expect(keys(child(basicData, 'global-geography').children!)).toEqual(['countries', 'states', 'districts']);
    expect(child(nodes, 'administration').children!.map((node) => node.route)).toEqual([
      ROUTES.systemAuditTrail,
      ROUTES.advancedTools.healthCheck,
      ROUTES.advancedTools.apiEndpoints,
      ROUTES.advancedTools.hangfireDashboard,
      ROUTES.systemErrorLogs,
      ROUTES.settings,
      ROUTES.systemUiTexts,
    ]);
  });

  it('hides grants the session does not hold', () => {
    const nodes = build({ ...superAdmin, permissions: ['States:View'] });
    const geography = child(child(nodes, 'basic-data').children!, 'global-geography');
    expect(keys(geography.children!)).toEqual(['states']);
    expect(child(nodes, 'administration').children!.map((node) => node.route)).toEqual([ROUTES.settings]);
  });

  it('marks the active branch without treating Home as a prefix', () => {
    const nodes = build(superAdmin);
    expect(isRouteActive(ROUTES.home, ROUTES.basicData.countries)).toBe(false);
    expect(isRouteActive(ROUTES.tenantManagement, `${ROUTES.tenantManagement}/`)).toBe(true);
    expect(containsActiveRoute(child(nodes, 'basic-data'), ROUTES.basicData.states)).toBe(true);
    expect(containsActiveRoute(child(nodes, 'administration'), ROUTES.basicData.states)).toBe(false);
  });
});
