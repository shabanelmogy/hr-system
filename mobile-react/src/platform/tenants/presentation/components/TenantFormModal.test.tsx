import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { TenantFormModal } from './TenantFormModal';

const formErrors = { name: { type: 'required', message: 'Name is required' } };

jest.mock('react-hook-form', () => ({
  Controller: ({ render: renderField, name }: { render: (args: { field: { name: string; value: string; onChange: jest.Mock; onBlur: jest.Mock; ref: jest.Mock } }) => React.ReactNode; name: string }) => renderField({
    field: { name, value: '', onChange: jest.fn(), onBlur: jest.fn(), ref: jest.fn() },
  }),
}));

jest.mock('@/src/core/validation', () => ({
  toFormErrorMap: () => ({ name: 'Name is required' }),
  useZodForm: () => ({
    clearErrors: jest.fn(),
    control: {},
    handleSubmit: (onValid: (value: unknown) => void) => () => onValid({}),
    watch: () => '2026-01-01',
    formState: { errors: formErrors, isDirty: false, isSubmitting: false },
  }),
}));

jest.mock('@/src/core/localization', () => ({
  useLocalization: () => ({ direction: 'ltr', isRTL: false }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@/src/shared/components', () => {
  const ReactNative = jest.requireActual<typeof import('react-native')>('react-native');
  const Field = ({ name }: { name?: string }) => <ReactNative.Text testID={`field-${name ?? 'unknown'}`} />;
  return {
    AppButton: ({ children, onPress }: { children?: React.ReactNode; onPress?: () => void }) => (
      <ReactNative.Pressable onPress={onPress} testID="tenant-form-go-identity"><ReactNative.Text>{children}</ReactNative.Text></ReactNative.Pressable>
    ),
    AppDateTimeField: Field,
    AppFormTabs: ({ tabs, value, onChange }: { tabs: { value: string; label: string; hasError?: boolean; content: React.ReactNode }[]; value: string; onChange: (value: string) => void }) => (
      <ReactNative.View testID="tenant-form-tabs">
        {tabs.map((tab) => (
          <ReactNative.Pressable key={tab.value} onPress={() => onChange(tab.value)} testID={`tab-${tab.value}`}>
            <ReactNative.Text>{`${tab.label}${tab.hasError ? ' !' : ''}`}</ReactNative.Text>
          </ReactNative.Pressable>
        ))}
        <ReactNative.Text testID="tenant-form-active-tab">{value}</ReactNative.Text>
        {tabs.find((tab) => tab.value === value)?.content}
      </ReactNative.View>
    ),
    AppStateView: ({ title }: { title?: string }) => <ReactNative.Text testID="tenant-form-state">{title}</ReactNative.Text>,
    AppForm: ({ children, errors, presentation, onSubmit }: { children: React.ReactNode; errors: Record<string, string>; presentation: string; onSubmit?: () => void }) => (
      <ReactNative.View testID="tenant-form">
        <ReactNative.Text testID="tenant-form-presentation">{presentation}</ReactNative.Text>
        <ReactNative.Text testID="tenant-form-submit">{onSubmit ? 'submit' : 'none'}</ReactNative.Text>
        <ReactNative.Text testID="tenant-form-errors">{JSON.stringify(errors)}</ReactNative.Text>
        {children}
      </ReactNative.View>
    ),
    AppSelectField: Field,
    AppSwitchField: Field,
    AppText: ({ children }: { children?: React.ReactNode }) => <ReactNative.Text>{children}</ReactNative.Text>,
    AppTextField: Field,
  };
});

const form = {
  identifier: 'demo', name: '', isActive: true, subscriptionStatus: 'free' as const, subscriptionStartedOn: '2026-01-01',
  subscriptionEndsOn: '', planName: 'Free', maxAdmins: '1', maxUsers: '5', billingEmail: '', contactName: '', contactPhone: '', notes: '',
  entitlements: [],
};

describe('TenantFormModal tabbed P-003 form', () => {
  it('uses one tabbed AppForm context and marks the tab that holds a validation error', async () => {
    const { getByTestId } = await render(
      <TenantFormModal
        form={{
          identifier: 'demo',
          name: '',
          isActive: true,
          subscriptionStatus: 'free',
          subscriptionStartedOn: '2026-01-01',
          subscriptionEndsOn: '',
          planName: 'Free',
          maxAdmins: '1',
          maxUsers: '5',
          billingEmail: '',
          contactName: '',
          contactPhone: '',
          notes: '',
          entitlements: [],
        }}
        isEdit={false}
        loading={false}
        onClose={jest.fn()}
        onSave={jest.fn()}
      />,
    );

    expect(getByTestId('tenant-form')).toBeTruthy();
    expect(getByTestId('tenant-form-presentation').props.children).toBe('fullScreen');
    expect(getByTestId('tenant-form-errors').props.children).toContain('Name is required');
  });
  it('orders Angular sections and shows a save-first state on Administrators for a new Tenant', async () => {
    const { getByTestId, getByText } = await render(
      <TenantFormModal form={form} isEdit={false} loading={false} onClose={jest.fn()} onSave={jest.fn()} renderAdministrators={() => null} />,
    );
    expect(getByText('tenantManagement.tabs.identity !')).toBeTruthy();
    expect(getByText('tenantManagement.tabs.subscription')).toBeTruthy();
    expect(getByText('tenantManagement.tabs.entitlements')).toBeTruthy();
    await fireEvent.press(getByTestId('tab-administrators'));
    expect(getByTestId('tenant-form-state').props.children).toBe('tenantManagement.saveBeforeAdministrators');
    expect(getByTestId('tenant-form-submit').props.children).toBe('none');
    await fireEvent.press(getByTestId('tenant-form-go-identity'));
    expect(getByTestId('tenant-form-active-tab').props.children).toBe('identity');
  });

  it('hosts the saved Tenant administrators workspace and hides Save on that tab', async () => {
    const renderAdministrators = jest.fn((tenantId: string) => <Text testID="admins">{tenantId}</Text>);
    const { getByTestId } = await render(
      <TenantFormModal form={form} initialSection="administrators" isEdit loading={false} onClose={jest.fn()} onSave={jest.fn()} renderAdministrators={renderAdministrators} tenantId="tenant-1" />,
    );
    expect(getByTestId('admins').props.children).toBe('tenant-1');
    expect(getByTestId('tenant-form-submit').props.children).toBe('none');
    await fireEvent.press(getByTestId('tab-subscription'));
    expect(getByTestId('tenant-form-submit').props.children).toBe('submit');
  });
});
