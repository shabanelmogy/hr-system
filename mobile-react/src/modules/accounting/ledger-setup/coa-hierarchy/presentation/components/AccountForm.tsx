import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { applyApiFieldErrors, toFormErrorMap, useZodForm } from '@/src/core/validation';
import { AppButton, AppForm, AppFormSection, AppSelectField, AppStateView, AppSwitchField, AppTextField, type AppSelectOption } from '@/src/shared/components';
import type { CurrencyLookup } from '@/src/modules/accounting/currencies';
import { applyInitialAccountCodeProposal } from '../../application/account-code-proposal-policy';
import type { Account, AccountLookup, AccountRequest, AccountType } from '../../domain/models/coa-hierarchy';
import { createAccountFormSchema } from '../validation/coa-hierarchy-schema';
import { createAccountMockDraft } from '../utils/mockData';

interface Props {
  item: Account | null;
  mode: 'create' | 'edit' | 'view';
  proposal?: string;
  proposalLoading?: boolean;
  proposalError?: string | null;
  onRetryProposal?: () => void;
  onParentChange?: (parentAccountId: number | null) => void;
  detailLoading?: boolean;
  detailError?: string | null;
  onRetryDetail?: () => void;
  accounts: readonly AccountLookup[];
  currencies: readonly CurrencyLookup[];
  lookupsLoading?: boolean;
  lookupsError?: string | null;
  onRetryLookups?: () => void;
  loading: boolean;
  initialParentId?: number | null;
  canManage: boolean;
  onClose: () => void;
  onSave: (request: AccountRequest) => Promise<void>;
  onEdit?: () => void;
  onLifecycle?: () => void;
}

const accountTypeValues: readonly AccountType[] = [1, 2, 3, 4, 5, 6];

export function AccountForm({ item, mode, proposal, proposalLoading = false, proposalError = null, onRetryProposal, onParentChange, detailLoading = false, detailError = null, onRetryDetail, accounts, currencies, lookupsLoading = false, lookupsError = null, onRetryLookups, loading, initialParentId = null, canManage, onClose, onSave, onEdit, onLifecycle }: Props) {
  const { t } = useTranslation();
  const schema = useMemo(() => createAccountFormSchema(t), [t]);
  type Values = z.infer<typeof schema>;
  const initialParent = item?.parentAccountId ?? initialParentId ?? 0;
  const initialParentAccount = initialParent > 0 ? accounts.find(account => account.id === initialParent) : undefined;
  const defaults = useMemo<Values>(() => ({
    code: item?.code ?? '',
    nameAr: item?.nameAr ?? '',
    nameEn: item?.nameEn ?? '',
    accountType: item?.accountType ?? initialParentAccount?.accountType ?? 1,
    parentAccountId: initialParent,
    allowPosting: item?.allowPosting ?? (initialParent > 0),
    manualPostingPolicy: item?.manualPostingPolicy ?? 1,
    currencyPolicy: item?.currencyPolicy ?? 1,
    specificCurrencyId: item?.specificCurrencyId ?? 0,
  }), [initialParent, initialParentAccount?.accountType, item]);
  const form = useZodForm<Values>(schema, { defaultValues: defaults });
  const [serverError, setServerError] = useState<string | null>(null);
  const currencyPolicy = useWatch({ control: form.control, name: 'currencyPolicy' });
  const proposalApplied = useRef(false);
  const codeManuallyEdited = useRef(false);
  const usedMockSamples = useRef(new Set<number>());
  const readOnly = mode === 'view';
  const disabled = readOnly || loading || detailLoading || lookupsLoading || Boolean(detailError);
  const mockDisabled = disabled || !canManage || (mode === 'create' && (proposalLoading || Boolean(proposalError))) || Boolean(lookupsError) || (!proposal && !item?.code);

  useEffect(() => {
    if (mode !== 'create' || codeManuallyEdited.current) return;
    const current = form.getValues('code');
    const next = applyInitialAccountCodeProposal(current, proposal, proposalApplied.current);
    proposalApplied.current = next.proposalApplied;
    if (next.code !== current) form.setValue('code', next.code, { shouldDirty: false, shouldValidate: false });
  }, [form, mode, proposal]);

  const parentOptions = useMemo<AppSelectOption<number>[]>(() => [
    { value: 0, label: t('coaHierarchy.accounts.noParent'), icon: 'remove-circle-outline' },
    ...accounts.filter(account => account.id !== item?.id && !account.allowPosting).map(account => ({ value: account.id, label: `${account.code} · ${account.nameEn}`, icon: 'git-branch-outline' as const })),
  ], [accounts, item?.id, t]);
  const accountTypeOptions = useMemo<AppSelectOption<number>[]>(() => accountTypeValues.map(value => ({
    value,
    label: t(`coaHierarchy.accountTypes.${value}`),
    icon: 'layers-outline',
  })), [t]);
  const currencyOptions = useMemo<AppSelectOption<number>[]>(() => currencies.map(currency => ({ value: currency.id, label: `${currency.currencyCode} · ${currency.nameEn}`, icon: 'cash-outline' })), [currencies]);

  const submit = form.handleSubmit(async values => {
    setServerError(null);
    try {
      await onSave({
        code: values.code,
        nameAr: values.nameAr,
        nameEn: values.nameEn,
        accountType: values.accountType,
        accountHierarchyLevelId: mode === 'edit' ? (item?.accountHierarchyLevelId ?? null) : null,
        parentAccountId: values.parentAccountId > 0 ? values.parentAccountId : null,
        allowPosting: values.allowPosting,
        manualPostingPolicy: values.manualPostingPolicy,
        currencyPolicy: values.currencyPolicy,
        specificCurrencyId: values.currencyPolicy === 3 && values.specificCurrencyId > 0 ? values.specificCurrencyId : null,
      });
    } catch (error) {
      if (!applyApiFieldErrors(form, error)) setServerError(error instanceof Error ? error.message : t('coaHierarchy.messages.saveFailed'));
    }
  });

  return <AppForm visible presentation="fullScreen" title={t(`coaHierarchy.accounts.form.${mode}Title`)} subtitle={t('coaHierarchy.accounts.form.subtitle')} icon={mode === 'create' ? 'add-circle-outline' : readOnly ? 'eye-outline' : 'create-outline'} errors={toFormErrorMap(form.formState.errors)} isDirty={form.formState.isDirty} submitting={loading || form.formState.isSubmitting} submitDisabled={detailLoading || lookupsLoading || Boolean(detailError) || Boolean(lookupsError) || (mode === 'create' && (proposalLoading || Boolean(proposalError)))} onCancel={onClose} onClearFieldError={name => form.clearErrors(name as keyof Values)} onSubmit={readOnly ? undefined : submit} submitLabel={t(mode === 'edit' ? 'common.update' : 'common.create')} serverError={serverError} mockDataAction={!readOnly ? { onGenerate: () => {
    const draft = createAccountMockDraft({ proposal: proposal ?? item?.code, accounts, currencies, preferredParentAccountId: item?.parentAccountId ?? initialParentId, excludedAccountId: item?.id, currentAllowPosting: item?.allowPosting, usedSampleIndexes: usedMockSamples.current });
    if (!draft) return;
    const options = { shouldDirty: true, shouldValidate: true };
    form.setValue('code', draft.code, options);
    form.setValue('nameAr', draft.nameAr, options);
    form.setValue('nameEn', draft.nameEn, options);
    form.setValue('accountType', draft.accountType, options);
    form.setValue('parentAccountId', draft.parentAccountId ?? 0, options);
    form.setValue('allowPosting', draft.allowPosting, options);
    form.setValue('manualPostingPolicy', draft.manualPostingPolicy, options);
    form.setValue('currencyPolicy', draft.currencyPolicy, options);
    form.setValue('specificCurrencyId', draft.specificCurrencyId ?? 0, options);
  }, disabled: mockDisabled } : undefined} contentContainerStyle={styles.content}>
    {detailLoading ? <AppStateView state="loading" /> : null}
    {detailError ? <AppStateView state="error" message={detailError} onRetry={onRetryDetail} /> : null}
    {mode === 'create' && proposalLoading ? <AppStateView state="loading" /> : null}
    {mode === 'create' && proposalError ? <AppStateView state="error" message={proposalError} onRetry={onRetryProposal} /> : null}
    {lookupsError ? <AppStateView state="error" message={lookupsError} onRetry={onRetryLookups} /> : null}
    <AppFormSection title={t('coaHierarchy.accounts.form.identity')} icon="git-branch-outline">
      {readOnly && item && canManage ? <View style={styles.actions}>{onEdit ? <AppButton variant="outline" onPress={onEdit} icon="create-outline">{t('common.edit')}</AppButton> : null}{onLifecycle ? <AppButton variant="outline" onPress={onLifecycle} icon={item.isDeleted ? 'refresh-outline' : 'archive-outline'}>{t(item.isDeleted ? 'common.restore' : 'common.archive')}</AppButton> : null}</View> : null}
      <Controller control={form.control} name="parentAccountId" render={({ field }) => <AppSelectField name={field.name} label={t('coaHierarchy.fields.parentAccount')} value={field.value} onChange={value => {
        const nextParent = Number(value);
        field.onChange(nextParent);
        if (mode === 'create') {
          const parent = nextParent > 0 ? accounts.find(account => account.id === nextParent) : undefined;
          if (parent) form.setValue('accountType', parent.accountType);
          if (!codeManuallyEdited.current) {
            proposalApplied.current = false;
            form.setValue('code', '', { shouldDirty: false, shouldValidate: false });
          }
          onParentChange?.(nextParent > 0 ? nextParent : null);
        }
      }} options={parentOptions} disabled={disabled} searchable={parentOptions.length > 12} />} />
      <Controller control={form.control} name="accountType" render={({ field }) => <AppSelectField name={field.name} label={t('coaHierarchy.fields.accountType')} value={field.value} onChange={value => field.onChange(Number(value) as AccountType)} options={accountTypeOptions} disabled={disabled} required />} />
      <Controller control={form.control} name="code" render={({ field }) => <AppTextField name={field.name} label={t('coaHierarchy.fields.code')} value={field.value} onChangeText={text => { if (mode === 'create') codeManuallyEdited.current = true; field.onChange(text); }} onBlur={field.onBlur} ref={field.ref} editable={!disabled} autoCapitalize="characters" maxLength={50} required />} />
      <Controller control={form.control} name="nameEn" render={({ field }) => <AppTextField name={field.name} label={t('coaHierarchy.fields.nameEn')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} ref={field.ref} editable={!disabled} maxLength={200} required />} />
      <Controller control={form.control} name="nameAr" render={({ field }) => <AppTextField name={field.name} label={t('coaHierarchy.fields.nameAr')} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} ref={field.ref} editable={!disabled} maxLength={200} required />} />
    </AppFormSection>
    <AppFormSection title={t('coaHierarchy.accounts.form.posting')} icon="document-text-outline">
      <Controller control={form.control} name="allowPosting" render={({ field, fieldState }) => <AppSwitchField name={field.name} label={t('coaHierarchy.fields.allowPosting')} value={field.value} onValueChange={field.onChange} disabled={disabled} error={fieldState.error?.message} />} />
      <Controller control={form.control} name="manualPostingPolicy" render={({ field }) => <AppSelectField name={field.name} label={t('coaHierarchy.fields.manualPostingPolicy')} value={field.value} onChange={value => field.onChange(Number(value))} disabled={disabled} required options={([1, 2, 3] as const).map(value => ({ value, label: t(`coaHierarchy.manualPosting.${value}`), icon: 'document-text-outline' }))} />} />
      <Controller control={form.control} name="currencyPolicy" render={({ field }) => <AppSelectField name={field.name} label={t('coaHierarchy.fields.currencyPolicy')} value={field.value} onChange={value => field.onChange(Number(value))} disabled={disabled} required options={([1, 2, 3] as const).map(value => ({ value, label: t(`coaHierarchy.currencyPolicy.${value}`), icon: 'cash-outline' }))} />} />
      {currencyPolicy === 3 ? <Controller control={form.control} name="specificCurrencyId" render={({ field }) => <AppSelectField name={field.name} label={t('coaHierarchy.fields.specificCurrency')} value={field.value} onChange={value => field.onChange(Number(value))} options={currencyOptions} disabled={disabled} required searchable={currencyOptions.length > 12} />} /> : null}
    </AppFormSection>
  </AppForm>;
}

const styles = StyleSheet.create({ content: { paddingBottom: 24 }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
