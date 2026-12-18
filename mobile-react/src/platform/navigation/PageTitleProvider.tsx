import { usePathname } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';

import { AppBarTitleProvider } from '@/src/shared/components';
import { getPageTitleKey } from './navigation-trail';

/** Resolves the current route's page title for the compact app bar and page headers. */
export function PageTitleProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const titleKey = getPageTitleKey(usePathname());

  return <AppBarTitleProvider title={titleKey ? t(titleKey) : null}>{children}</AppBarTitleProvider>;
}
