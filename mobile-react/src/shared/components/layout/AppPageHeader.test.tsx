/* eslint-disable @typescript-eslint/no-require-imports */
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AppBarTitleProvider } from './AppBarTitle';
import { AppPageHeader } from './AppPageHeader';

jest.mock('@/src/core/localization', () => ({ useLocalization: () => ({ direction: 'ltr' }) }));
jest.mock('@/src/shared/components/typography/AppText', () => {
  const Native = require('react-native');
  return { AppText: ({ children }: { children: string }) => <Native.Text>{children}</Native.Text> };
});

let mockWidth = 390;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: mockWidth, height: 800, scale: 2, fontScale: 1 }),
}));

function setWidth(width: number) {
  mockWidth = width;
}

it('leaves the page title to the compact app bar and keeps subtitle and action', async () => {
  setWidth(390);
  await render(<AppBarTitleProvider title="Countries"><AppPageHeader action={<Text>Add</Text>} subtitle="Manage countries" title="Countries" /></AppBarTitleProvider>);
  expect(screen.queryByText('Countries')).toBeNull();
  expect(screen.getByText('Manage countries')).toBeTruthy();
  expect(screen.getByText('Add')).toBeTruthy();
});

it('renders nothing when a compact page header has only its title', async () => {
  setWidth(390);
  await render(<AppBarTitleProvider title="Settings"><AppPageHeader compact subtitle="" title="Settings" /></AppBarTitleProvider>);
  expect(screen.toJSON()).toBeNull();
});

it('keeps section titles and wide-layout titles', async () => {
  setWidth(390);
  await render(<AppBarTitleProvider title="Settings"><AppPageHeader subtitle="Device" title="Device preferences" variant="section" /></AppBarTitleProvider>);
  expect(screen.getByText('Device preferences')).toBeTruthy();
  setWidth(1024);
  await render(<AppBarTitleProvider title="Countries"><AppPageHeader subtitle="Manage" title="Countries" /></AppBarTitleProvider>);
  expect(screen.getByText('Countries')).toBeTruthy();
});

it('keeps the title when the app bar has no page title', async () => {
  setWidth(390);
  await render(<AppPageHeader subtitle="Manage" title="Countries" />);
  expect(screen.getByText('Countries')).toBeTruthy();
});
