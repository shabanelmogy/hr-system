/* eslint-disable @typescript-eslint/no-require-imports */
import { render, screen } from '@testing-library/react-native';

import { AppBarTitleProvider } from '@/src/shared/components/layout/AppBarTitle';
import { AppAppBar } from './AppAppBar';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/core/localization', () => ({ useLocalization: () => ({ direction: 'ltr' }) }));
jest.mock('@/src/core/theme', () => ({
  useAppTheme: () => ({ theme: { colors: { primary: '#123', onPrimary: '#fff', onPrimaryMuted: '#fff3', border: '#ccc', text: '#000', danger: '#c00', onDanger: '#fff' } } }),
}));
jest.mock('@/src/platform/auth', () => ({
  useAuth: () => ({ session: { roles: [] } }),
  useLogout: () => ({ isLoggingOut: false, logout: jest.fn() }),
}));
jest.mock('@/src/platform/tenant-access', () => {
  const Native = require('react-native');
  return {
    TenantNameBadge: () => <Native.Text>tenant-badge</Native.Text>,
    CompanyContextSwitcher: () => <Native.Text>company-switcher</Native.Text>,
  };
});
jest.mock('@/src/shared/components', () => {
  const Native = require('react-native');
  const title = jest.requireActual('@/src/shared/components/layout/AppBarTitle');
  return {
    ...title,
    AppIcon: () => null,
    AppIconButton: ({ label }: { label: string }) => <Native.Pressable accessibilityLabel={label} />,
    AppText: ({ children, testID }: { children: string; testID?: string }) => <Native.Text testID={testID}>{children}</Native.Text>,
  };
});
jest.mock('./NavigationContextActions', () => ({ useNavigationContextActions: () => ({ primary: null }) }));

let mockWidth = 390;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWidth, height: 800, scale: 2, fontScale: 1 }),
}));

function setWidth(width: number) {
  mockWidth = width;
}

it('shows the current page title in place of the app name on compact widths', async () => {
  setWidth(390);
  await render(<AppBarTitleProvider title="Countries"><AppAppBar showDrawer showLogout showPageTitle /></AppBarTitleProvider>);
  expect(screen.getByTestId('app-bar-page-title')).toHaveTextContent('Countries');
  expect(screen.queryByText('common.appName')).toBeNull();
  expect(screen.queryByText('tenant-badge')).toBeNull();
  expect(screen.getByText('company-switcher')).toBeTruthy();
});

it('keeps the branded bar on wide layouts and outside the main workspace', async () => {
  setWidth(1024);
  await render(<AppBarTitleProvider title="Countries"><AppAppBar showDrawer showLogout showPageTitle /></AppBarTitleProvider>);
  expect(screen.queryByTestId('app-bar-page-title')).toBeNull();
  expect(screen.getByText('common.appName')).toBeTruthy();
  expect(screen.getByText('tenant-badge')).toBeTruthy();
  setWidth(390);
  await render(<AppBarTitleProvider title="Countries"><AppAppBar /></AppBarTitleProvider>);
  expect(screen.queryByTestId('app-bar-page-title')).toBeNull();
});

it('falls back to the brand when the page has no registered title', async () => {
  setWidth(390);
  await render(<AppBarTitleProvider title={null}><AppAppBar showDrawer showLogout showPageTitle /></AppBarTitleProvider>);
  expect(screen.queryByTestId('app-bar-page-title')).toBeNull();
  expect(screen.getByText('tenant-badge')).toBeTruthy();
});
