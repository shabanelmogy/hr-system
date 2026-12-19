/* eslint-disable @typescript-eslint/no-require-imports */
import type { PropsWithChildren, ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { UserBranchAccessForm } from './UserBranchAccessForm';
import type { UserBranchAccess } from '../../../domain/models/administration';

jest.mock('react-i18next', () => ({
  initReactI18next: { type: '3rdParty', init: jest.fn() },
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', resolvedLanguage: 'en' },
  }),
}));

jest.mock('@/src/shared/contexts/AppReadOnlyContext', () => ({
  useAppReadOnly: () => ({ isReadOnly: false }),
}));

jest.mock('@/src/shared/components', () => {
  const Native = require('react-native');
  const { useDiscardChanges } = jest.requireActual(
    '@/src/shared/components/dialogs/discard-changes/useDiscardChanges',
  );
  return {
    useDiscardChanges,
    AppForm: ({
      children,
      onSubmit,
      submitLabel,
    }: PropsWithChildren<{ onSubmit?: () => void; submitLabel?: string }>) => (
      <Native.View>
        {children}
        {onSubmit ? (
          <Native.Pressable onPress={onSubmit}>
            <Native.Text>{submitLabel}</Native.Text>
          </Native.Pressable>
        ) : null}
      </Native.View>
    ),
    AppFormSection: ({ children }: PropsWithChildren) => <Native.View>{children}</Native.View>,
    AppStateView: ({ message }: { message?: string }) => <Native.Text>{message}</Native.Text>,
    AppText: ({ children }: { children: ReactNode }) => <Native.Text>{children}</Native.Text>,
    AppButton: ({ children, onPress }: PropsWithChildren<{ onPress: () => void }>) => (
      <Native.Pressable onPress={onPress}>
        <Native.Text>{children}</Native.Text>
      </Native.Pressable>
    ),
    AppSegmentedControl: ({
      options,
      onChange,
    }: {
      options: { value: string; label: string }[];
      onChange: (value: string) => void;
    }) => (
      <Native.View>
        {options.map((opt) => (
          <Native.Pressable key={opt.value} onPress={() => onChange(opt.value)}>
            <Native.Text>{opt.label}</Native.Text>
          </Native.Pressable>
        ))}
      </Native.View>
    ),
    AppMultiSelectField: ({ error, label }: { error?: string; label: string }) => (
      <Native.View>
        <Native.Text>{label}</Native.Text>
        {error ? <Native.Text>{error}</Native.Text> : null}
      </Native.View>
    ),
    DiscardChangesDialog: () => null,
    showToast: { error: jest.fn(), success: jest.fn() },
  };
});

const sample: UserBranchAccess = {
  userId: 'u-1',
  userName: 'ali',
  companyId: 1,
  companyName: 'Test Co',
  mode: 'SelectedBranches',
  selectedBranchIds: [],
  revision: 2,
  availableBranches: [
    { branchId: 10, code: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة', isActive: true },
  ],
};

describe('UserBranchAccessForm', () => {
  it('shows validation error when SelectedBranches has no branches', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    const { getByText } = await render(
      <UserBranchAccessForm
        canEdit
        error={null}
        loading={false}
        onClose={jest.fn()}
        onReload={jest.fn()}
        onSave={onSave}
        value={sample}
        visible
      />,
    );

    fireEvent.press(getByText('common.save'));
    await waitFor(() => {
      expect(getByText('userBranchAccess.branchesRequired')).toBeTruthy();
    });
    expect(onSave).not.toHaveBeenCalled();
  });
});
