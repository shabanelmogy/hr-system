import { usePathname, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { asHref, ROUTES } from '@/src/core/constants/routes';
import { useLocalization } from '@/src/core/localization';
import { getModuleSequenceAccent, useAppTheme } from '@/src/core/theme';
import { canAccessRoute, isAuthorized, useAuth, type PermissionString } from '@/src/platform/auth';
import { useAccessibleModules } from '@/src/platform/modules';
import { AppIcon, AppText } from '@/src/shared/components';
import {
  buildMainNavigation,
  containsActiveRoute,
  isRouteActive,
  type MainNavigationNode,
} from './main-navigation';

/**
 * Route-driven main menu used by every drawer, so the same tree (Home, Basic data, workspace
 * entries, Administration) is available from any screen, as in the web-angular sidebar.
 */
export function MainNavigationMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useAuth();
  const canViewBranches = canAccessRoute(ROUTES.administration.branches, session);
  const modules = useAccessibleModules(canViewBranches);
  const canOpenBranches = canViewBranches && modules.data?.some(module =>
    module.code === 'hr' && module.submodules.some(area => area.code === 'basic-data'));
  const pathname = usePathname();
  const nodes = useMemo(
    () => buildMainNavigation({
      canAccess: (route) => canAccessRoute(route, session),
      hasPermission: (permission) => isAuthorized(session, { permissions: [permission as PermissionString] }),
      canOpenBranches: canOpenBranches === true,
    }),
    [session, canOpenBranches],
  );
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  return (
    <View accessibilityRole="menu" style={styles.list}>
      {nodes.map((node, index) => (
        <MenuNode
          accentIndex={index}
          depth={0}
          key={node.key}
          node={node}
          onNavigate={onNavigate}
          onToggle={(key, expanded) => setOverrides((current) => ({ ...current, [key]: expanded }))}
          overrides={overrides}
          pathname={pathname}
        />
      ))}
    </View>
  );
}

interface MenuNodeProps {
  node: MainNavigationNode;
  depth: number;
  accentIndex: number;
  pathname: string;
  overrides: Record<string, boolean>;
  onToggle: (key: string, expanded: boolean) => void;
  onNavigate?: () => void;
}

function MenuNode({ node, depth, accentIndex, pathname, overrides, onToggle, onNavigate }: MenuNodeProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { direction, isRTL } = useLocalization();
  const { theme } = useAppTheme();
  const isGroup = Boolean(node.children?.length);
  const active = !isGroup && isRouteActive(node.route, pathname);
  const expanded = isGroup && (overrides[node.key] ?? containsActiveRoute(node, pathname));
  const iconColor = active ? theme.colors.primary : getModuleSequenceAccent(theme, undefined, accentIndex);
  const press = () => {
    if (isGroup) {
      onToggle(node.key, !expanded);
      return;
    }
    if (!node.route) return;
    onNavigate?.();
    if (!active) router.navigate(asHref(node.route));
  };

  return (
    <View>
      <Pressable
        accessibilityRole={isGroup ? 'button' : 'link'}
        accessibilityState={isGroup ? { expanded } : { selected: active }}
        onPress={press}
        style={({ pressed }) => [
          styles.row,
          {
            direction,
            marginStart: 10 + depth * 16,
            borderRadius: theme.radius.full,
            backgroundColor: active ? theme.colors.surfaceMuted : 'transparent',
            opacity: pressed ? 0.7 : 1,
          },
        ]}
        testID={`main-navigation-${node.key}`}>
        <AppIcon color={iconColor} name={node.icon} size={depth === 0 ? 22 : 20} />
        <AppText
          numberOfLines={1}
          style={[styles.label, { color: active ? theme.colors.primary : theme.colors.textMuted }]}
          weight={active || isGroup ? '700' : '600'}>
          {t(node.labelKey)}
        </AppText>
        {isGroup ? (
          <AppIcon
            color={theme.colors.textMuted}
            name={expanded ? 'chevron-down' : isRTL ? 'chevron-back' : 'chevron-forward'}
            size={16}
          />
        ) : null}
      </Pressable>
      {expanded
        ? node.children!.map((child, index) => (
          <MenuNode
            accentIndex={accentIndex + index + 1}
            depth={depth + 1}
            key={child.key}
            node={child}
            onNavigate={onNavigate}
            onToggle={onToggle}
            overrides={overrides}
            pathname={pathname}
          />
        ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 2,
    paddingBottom: 12,
  },
  row: {
    minHeight: 48,
    marginEnd: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    letterSpacing: 0,
  },
});
