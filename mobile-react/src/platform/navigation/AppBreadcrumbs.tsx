import { usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { asHref } from '@/src/core/constants/routes';
import { useLocalization } from '@/src/core/localization';
import { useAppTheme } from '@/src/core/theme';
import { AppIcon, AppText, isCompactAppBarWidth } from '@/src/shared/components';
import { getCompactTrail, getNavigationTrail } from './navigation-trail';

export function AppBreadcrumbs() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const { direction, isRTL } = useLocalization();
  const { theme } = useAppTheme();
  const { width } = useWindowDimensions();
  const fullTrail = getNavigationTrail(pathname);
  const breadcrumbs = fullTrail && isCompactAppBarWidth(width) ? getCompactTrail(fullTrail) : fullTrail;

  const syncScrollPosition = useCallback(() => {
    if (!scrollRef.current) return;

    if (isRTL) {
      scrollRef.current.scrollToEnd({ animated: false });
      return;
    }

    scrollRef.current.scrollTo({ animated: false, x: 0, y: 0 });
  }, [isRTL]);

  const handleContainerLayout = useCallback((_event: LayoutChangeEvent) => {
    syncScrollPosition();
  }, [syncScrollPosition]);

  const handleContentSizeChange = useCallback(() => {
    syncScrollPosition();
  }, [syncScrollPosition]);

  useEffect(() => {
    syncScrollPosition();
  }, [syncScrollPosition]);

  if (!breadcrumbs?.length) {
    return null;
  }

  return (
    <View
      accessibilityLabel={t('navigation.breadcrumbs')}
      accessibilityRole="header"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
      onLayout={handleContainerLayout}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { direction }]}
        horizontal
        onContentSizeChange={handleContentSizeChange}
        showsHorizontalScrollIndicator={false}>
        {breadcrumbs.map((item, index) => {
          const isCurrent = breadcrumbs === fullTrail && index === breadcrumbs.length - 1;
          const targetRoute = item.route;

          return (
            <View key={item.key} style={[styles.item, { direction }]}>
              {index > 0 ? (
                <AppIcon
                  color={theme.colors.textMuted}
                  name={isRTL ? 'chevron-back' : 'chevron-forward'}
                  size={14}
                />
              ) : null}
              {isCurrent || !targetRoute ? (
                <AppText
                  color={isCurrent ? 'default' : 'muted'}
                  numberOfLines={1}
                  variant="caption"
                  weight={isCurrent ? '700' : '500'}>
                  {t(item.labelKey)}
                </AppText>
              ) : (
                <Pressable
                  accessibilityRole="link"
                  hitSlop={8}
                  onPress={() => router.navigate(asHref(targetRoute))}
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                  <AppText color="primary" numberOfLines={1} variant="caption" weight="600">
                    {t(item.labelKey)}
                  </AppText>
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 32,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  content: {
    minWidth: '100%',
    minHeight: 32,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginEnd: 6,
  },
  link: {
    borderRadius: 4,
  },
  pressed: {
    opacity: 0.55,
  },
});
