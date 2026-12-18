import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useLocalization } from '@/src/core/localization';
import { AppText } from '@/src/shared/components/typography/AppText';
import { isCompactAppBarWidth, useAppBarTitle } from './AppBarTitle';

export interface AppPageHeaderProps {
  title: string;
  subtitle: string;
  action?: ReactNode;
  compact?: boolean;
  /**
   * `page` headers drop their title on compact widths when the app bar already shows the page
   * title; `section` headers always keep it.
   */
  variant?: 'page' | 'section';
}

export function AppPageHeader({
  title,
  subtitle,
  action,
  compact = false,
  variant = 'page',
}: AppPageHeaderProps) {
  const { direction } = useLocalization();
  const { width } = useWindowDimensions();
  const appBarTitle = useAppBarTitle();
  const titleInAppBar = variant === 'page' && Boolean(appBarTitle) && isCompactAppBarWidth(width);
  const showSubtitle = !compact && Boolean(subtitle);

  if (titleInAppBar && !showSubtitle && !action) return null;

  return (
    <View style={[styles.container, compact && styles.compactContainer, { direction }]}>
      <View style={styles.text}>
        {!titleInAppBar ? (
          <AppText numberOfLines={1} variant="titleSmall">
            {title}
          </AppText>
        ) : null}
        {showSubtitle ? (
          <AppText color="muted" numberOfLines={1} variant="caption">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  compactContainer: {
    marginBottom: 8,
  },
});
