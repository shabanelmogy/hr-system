import { DrawerActions } from 'expo-router/react-navigation';
import { Drawer, type DrawerContentComponentProps } from 'expo-router/drawer';
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ROUTES } from '@/src/core/constants/routes';
import { useLocalization } from '@/src/core/localization';
import { useAppTheme } from '@/src/core/theme';
import { useCanAccessRoute } from '@/src/platform/auth';
import { BASIC_DATA_SCREENS } from '../constants/basic-data-screens';
import { AppNavigationHeader, ModuleDrawerContent } from '@/src/platform/navigation';
import { AppIcon } from '@/src/shared/components';

/**
 * `drawerContent` lets the app layer show the shared main navigation instead of the module
 * drawer, so Basic data screens keep the same menu as the rest of the workspace.
 */
export function BasicDataLayout({
  drawerContent,
}: { drawerContent?: (props: DrawerContentComponentProps) => ReactNode } = {}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const { isRTL } = useLocalization();
  const { theme } = useAppTheme();
  const permanentDrawer = width >= 960;
  const canViewOverview = useCanAccessRoute(ROUTES.basicData.root);
  const canViewGeographicalInformation = useCanAccessRoute(
    ROUTES.basicData.geographicalInformation,
  );
  const canViewOrganizationalStructure = useCanAccessRoute(
    ROUTES.basicData.organizationalStructure,
  );

  return (
    <Drawer
      drawerContent={drawerContent ?? ((props) => (
        <ModuleDrawerContent
          moduleKey="referenceData"
          {...props}
          description={t('basicData.description')}
          icon="server-outline"
          title={t('basicData.title')}
        />
      ))}
      screenOptions={({ navigation }) => ({
        drawerPosition: isRTL ? 'right' : 'left',
        drawerType: permanentDrawer ? 'permanent' : 'front',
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
            onDrawerPress={() => navigation.dispatch(DrawerActions.toggleDrawer())}
            showDrawer={!permanentDrawer}
            showLogout
          />
        ),
        sceneStyle: {
          backgroundColor: theme.colors.background,
        },
      })}>
      <Drawer.Screen
        name={BASIC_DATA_SCREENS.overview}
        options={{
          drawerItemStyle: canViewOverview ? undefined : { display: 'none' },
          title: t('navigation.overview'),
          drawerIcon: ({ color, size }) => (
            <AppIcon color={color} name="grid-outline" size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name={BASIC_DATA_SCREENS.geographicalInformation}
        options={{
          drawerItemStyle: canViewGeographicalInformation ? undefined : { display: 'none' },
          title: t('navigation.globalGeography'),
          drawerIcon: ({ color, size }) => (
            <AppIcon color={color} name="earth-outline" size={size} />
          ),
        }}
      />
      <Drawer.Screen
        name={BASIC_DATA_SCREENS.organizationalStructure}
        options={{
          drawerItemStyle: canViewOrganizationalStructure ? undefined : { display: 'none' },
          title: t('navigation.organizationalStructure'),
          drawerIcon: ({ color, size }) => (
            <AppIcon color={color} name="business-outline" size={size} />
          ),
        }}
      />
    </Drawer>
  );
}
