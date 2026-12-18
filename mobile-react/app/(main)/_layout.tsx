import { DrawerActions } from 'expo-router/react-navigation';
import { router } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import { useTranslation } from 'react-i18next';

import { asHref, ROUTES } from '@/src/core/constants/routes';
import { useLocalization } from '@/src/core/localization';
import { useAppTheme } from '@/src/core/theme';
import { canAccessRoute, MAIN_DRAWER_ROUTES, useAuth } from '@/src/platform/auth';
import { useUnreadNotificationCount } from '@/src/platform/notifications';
import { OfflineOperationsPolicyProvider } from '@/src/platform/offline-operations';
import { TenantAccessProvider } from '@/src/platform/tenant-access';
import { AppDrawerContent, MainLayout } from '@/src/shell/layouts';
import { AppNavigationHeader, NavigationContextActionsProvider, PageTitleProvider } from '@/src/platform/navigation';
import { FiscalYearContextSwitcher } from '@/src/modules/accounting/fiscal-years';
import { AppIcon } from '@/src/shared/components';
import { OfflineSyncCoordinator } from '@/src/shell';
import { CompanyLocalizationBridge } from '@/src/platform/tenant-administration/company-localizations';
import { ErrorLogCaptureBridge } from '@/src/platform/tools/error-logs/runtime';

// Deep links into the workspace keep Home underneath. The screen opened after sign-in is the
// first MAIN_DRAWER_ROUTES entry, which is Home (Super Admin dashboard or module launcher).
export const unstable_settings = {
  initialRouteName: '(tabs)',
};

export default function ProtectedRouteLayout() {
  const { t } = useTranslation();
  const { isRTL } = useLocalization();
  const { theme } = useAppTheme();
  const { session } = useAuth();
  const canViewNotifications = canAccessRoute(ROUTES.notifications, session);
  const unreadNotifications = useUnreadNotificationCount(canViewNotifications).data ?? 0;
  const notificationLabel = unreadNotifications > 0
    ? `${t('navigation.notifications')} (${unreadNotifications > 99 ? '99+' : unreadNotifications})`
    : t('navigation.notifications');

  return (
    <NavigationContextActionsProvider primary={<FiscalYearContextSwitcher compact tone="onPrimary" />}>
      <OfflineOperationsPolicyProvider>
        <TenantAccessProvider>
        <OfflineSyncCoordinator />
        <CompanyLocalizationBridge />
        <ErrorLogCaptureBridge />
        <MainLayout>
        <PageTitleProvider>
        <Drawer
          drawerContent={(props) => <AppDrawerContent {...props} />}
          screenOptions={({ navigation }) => ({
            drawerPosition: isRTL ? 'right' : 'left',
            drawerType: 'front',
            drawerStyle: {
              width: 286,
              backgroundColor: theme.colors.surface,
            },
            drawerActiveTintColor: theme.colors.primary,
            drawerInactiveTintColor: theme.colors.textMuted,
            drawerActiveBackgroundColor: theme.colors.surfaceMuted,
            drawerLabelStyle: {
              fontSize: 14,
              fontWeight: '600',
              letterSpacing: 0,
            },
            header: () => (
              <AppNavigationHeader
                notificationCount={unreadNotifications}
                onDrawerPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
                onNotificationsPress={() => router.push(asHref(ROUTES.notifications))}
                showDrawer
                showLogout
                showNotifications={canViewNotifications}
              />
            ),
            sceneStyle: {
              backgroundColor: theme.colors.background,
            },
          })}>
          {MAIN_DRAWER_ROUTES.map((definition) => {
            const accessible = canAccessRoute(definition.path, session);
            const title = definition.name === 'notifications'
              ? notificationLabel
              : t(definition.titleKey);

            return (
              <Drawer.Screen
                key={definition.name}
                name={definition.name}
                options={{
                  drawerItemStyle: accessible && !definition.hidden ? undefined : { display: 'none' },
                  headerShown: definition.headerShown,
                  title,
                  drawerIcon: ({ color, size }) => (
                    <AppIcon color={color} name={definition.icon} size={size} />
                  ),
                }}
              />
            );
          })}
          <Drawer.Screen
            name="modal"
            options={{
              drawerItemStyle: { display: 'none' },
              title: t('modal.title'),
            }}
          />
        </Drawer>
        </PageTitleProvider>
        </MainLayout>
        </TenantAccessProvider>
      </OfflineOperationsPolicyProvider>
    </NavigationContextActionsProvider>
  );
}
