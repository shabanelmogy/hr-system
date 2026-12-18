import { createContext, type PropsWithChildren, useContext } from 'react';

/** Widths below this value use the compact app bar, which shows the current page title. */
export const COMPACT_APP_BAR_MAX_WIDTH = 600;

export function isCompactAppBarWidth(width: number): boolean {
  return width < COMPACT_APP_BAR_MAX_WIDTH;
}

const AppBarTitleContext = createContext<string | null>(null);

/** Provides the translated title of the current page to the app bar and page headers. */
export function AppBarTitleProvider({ children, title }: PropsWithChildren<{ title: string | null }>) {
  return <AppBarTitleContext.Provider value={title}>{children}</AppBarTitleContext.Provider>;
}

/** Current page title shown by the compact app bar, or null when the page has none. */
export function useAppBarTitle(): string | null {
  return useContext(AppBarTitleContext);
}
