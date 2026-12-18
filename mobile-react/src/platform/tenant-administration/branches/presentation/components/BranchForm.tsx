import { useMemo, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { toFormErrorMap, useZodForm } from '@/src/core/validation';
import { AppForm, AppFormSection, AppSwitchField, AppTextField } from '@/src/shared/components';

import type { Branch, BranchRequest } from '../../domain/models/branch';
import { getNextBranchMockData } from '../utils/branch-mock-data';
import { createBranchSchema } from '../validation/branch-schema';

interface Props {
  item: Branch | null;
  mode: 'create' | 'edit' | 'view';
  loading: boolean;
  onClose: () => void;
  onSave: (request: BranchRequest) => Promise<void>;
}

export function BranchForm({ item, mode, loading, onClose, onSave }: Props) {
  const { t } = useTranslation();
  const readOnly = mode === 'view';
  const schema = useMemo(() => createBranchSchema(t), [t]);
  type FormValues = z.infer<typeof schema>;

  const defaults = useMemo<FormValues>(() => ({
    code: item?.code ?? '',
    nameEn: item?.nameEn ?? '',
    nameAr: item?.nameAr ?? '',
    timeZoneId: item?.timeZoneId ?? 'UTC',
    openedOn: item?.openedOn ?? new Date().toISOString().slice(0, 10),
    email: item?.email ?? '',
    phone: item?.phone ?? '',
    isHeadquarters: item?.isHeadquarters ?? false,
  }), [item]);

  const {
    clearErrors,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useZodForm<FormValues>(schema, { defaultValues: defaults });

  const usedMockIndexes = useRef(new Set<number>());
  const disabled = readOnly || loading;

  const field = (name: keyof FormValues, label: string, props: Record<string, unknown> = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field: current }) => (
        <AppTextField
          editable={!disabled}
          label={label}
          name={current.name}
          onBlur={current.onBlur}
          onChangeText={current.onChange}
          ref={current.ref}
          value={String(current.value ?? '')}
          {...props}
        />
      )}
    />
  );

  const submit = handleSubmit(async (values) => {
    await onSave({
      code: values.code.trim().toUpperCase(),
      nameEn: values.nameEn.trim(),
      nameAr: values.nameAr.trim(),
      timeZoneId: values.timeZoneId.trim() || undefined,
      openedOn: values.openedOn.trim() || undefined,
      email: values.email.trim() || undefined,
      phone: values.phone.trim() || undefined,
      isHeadquarters: values.isHeadquarters,
    });
  });

  const generateMockData = () => {
    const sample = getNextBranchMockData(usedMockIndexes.current);
    const options = { shouldDirty: true, shouldValidate: true };
    setValue('code', sample.code, options);
    setValue('nameAr', sample.nameAr, options);
    setValue('nameEn', sample.nameEn, options);
    setValue('timeZoneId', sample.timeZoneId ?? 'Africa/Cairo', options);
    setValue('openedOn', sample.openedOn ?? new Date().toISOString().slice(0, 10), options);
    setValue('email', sample.email ?? '', options);
    setValue('phone', sample.phone ?? '', options);
    setValue('isHeadquarters', sample.isHeadquarters ?? false, options);
  };

  return (
    <AppForm
      contentContainerStyle={styles.content}
      errors={toFormErrorMap(errors)}
      icon={mode === 'create' ? 'add-circle-outline' : readOnly ? 'eye-outline' : 'create-outline'}
      isDirty={isDirty}
      mockDataAction={__DEV__ && !readOnly ? { onGenerate: generateMockData, disabled: loading } : undefined}
      onCancel={onClose}
      onClearFieldError={(name) => clearErrors(name as keyof FormValues)}
      onSubmit={readOnly ? undefined : submit}
      presentation="fullScreen"
      style={styles.form}
      submitting={loading || isSubmitting}
      submitLabel={t('common.save')}
      subtitle={t('organizationalStructure.formSubtitle')}
      title={t(`organizationalStructure.form.${mode}`, { resource: t('organizationalStructure.resources.branches') })}
      visible
    >
      <AppFormSection icon="pricetag-outline" title={t('organizationalStructure.identity')}>
        {field('code', t('organizationalStructure.fields.code'), { autoCapitalize: 'characters', required: true })}
        {field('nameEn', t('organizationalStructure.fields.nameEn'), { required: true })}
        {field('nameAr', t('organizationalStructure.fields.nameAr'), { required: true })}
      </AppFormSection>
      <AppFormSection icon="business-outline" title={t('organizationalStructure.branchDetails')}>
        {field('timeZoneId', t('organizationalStructure.fields.timeZone'))}
        {field('openedOn', t('organizationalStructure.fields.openedOn'))}
        {field('email', t('organizationalStructure.fields.email'), { keyboardType: 'email-address' })}
        {field('phone', t('organizationalStructure.fields.phone'), { keyboardType: 'phone-pad' })}
        <Controller
          control={control}
          name="isHeadquarters"
          render={({ field: current }) => (
            <AppSwitchField
              disabled={disabled}
              icon="home-outline"
              label={t('organizationalStructure.fields.headquarters')}
              name={current.name}
              onValueChange={current.onChange}
              value={current.value}
            />
          )}
        />
      </AppFormSection>
    </AppForm>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  form: { gap: 16 },
});
