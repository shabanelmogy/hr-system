import { useMemo, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

import { toFormErrorMap, useZodForm } from '@/src/core/validation';
import { AppForm, AppFormSection, AppSelectField, AppTextField } from '@/src/shared/components';

import type { CostCenter, CostCenterRequest } from '../../domain/models/cost-center';
import { useCostCenterLookup } from '../queries/use-cost-centers';
import { getNextCostCenterMockData } from '../utils/cost-center-mock-data';
import { createCostCenterSchema } from '../validation/cost-center-schema';

interface Props {
  item: CostCenter | null;
  initialParentCostCenterId?: number;
  mode: 'create' | 'edit' | 'view';
  loading: boolean;
  onClose: () => void;
  onSave: (request: CostCenterRequest) => Promise<void>;
}

export function CostCenterForm({
  item,
  initialParentCostCenterId,
  mode,
  loading,
  onClose,
  onSave,
}: Props) {
  const { t } = useTranslation();
  const readOnly = mode === 'view';
  const schema = useMemo(() => createCostCenterSchema(t), [t]);
  type FormValues = z.infer<typeof schema>;

  const defaults = useMemo<FormValues>(() => ({
    code: item?.code ?? '',
    nameEn: item?.nameEn ?? '',
    nameAr: item?.nameAr ?? '',
    descriptionEn: item?.descriptionEn ?? '',
    descriptionAr: item?.descriptionAr ?? '',
    parentCostCenterId: item?.parentCostCenterId ?? initialParentCostCenterId ?? 0,
  }), [initialParentCostCenterId, item]);

  const {
    clearErrors,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useZodForm<FormValues>(schema, { defaultValues: defaults });

  const lookup = useCostCenterLookup(true);
  const usedMockIndexes = useRef(new Set<number>());
  const disabled = readOnly || loading;

  const parentOptions = useMemo(
    () =>
      (lookup.data ?? [])
        .filter((candidate) => candidate.id !== item?.id)
        .map((candidate) => ({
          value: candidate.id,
          label: `${candidate.code} — ${candidate.nameEn} (${candidate.nameAr})`,
          icon: 'business-outline' as const,
        })),
    [item?.id, lookup.data],
  );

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
      descriptionEn: values.descriptionEn.trim() || undefined,
      descriptionAr: values.descriptionAr.trim() || undefined,
      parentCostCenterId: values.parentCostCenterId || undefined,
    });
  });

  const generateMockData = () => {
    const sample = getNextCostCenterMockData(usedMockIndexes.current);
    const options = { shouldDirty: true, shouldValidate: true };
    setValue('code', sample.code, options);
    setValue('nameAr', sample.nameAr, options);
    setValue('nameEn', sample.nameEn, options);
    setValue('descriptionAr', sample.descriptionAr ?? '', options);
    setValue('descriptionEn', sample.descriptionEn ?? '', options);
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
      title={t(`organizationalStructure.form.${mode}`, { resource: t('organizationalStructure.resources.cost-centers') })}
      visible
    >
      <AppFormSection icon="pricetag-outline" title={t('organizationalStructure.identity')}>
        {field('code', t('organizationalStructure.fields.code'), { autoCapitalize: 'characters', required: true })}
        {field('nameEn', t('organizationalStructure.fields.nameEn'), { required: true })}
        {field('nameAr', t('organizationalStructure.fields.nameAr'), { required: true })}
      </AppFormSection>
      <AppFormSection icon="git-branch-outline" title={t('organizationalStructure.parent')}>
        <Controller
          control={control}
          name="parentCostCenterId"
          render={({ field: current }) => (
            <AppSelectField
              disabled={disabled}
              label={t('organizationalStructure.fields.parentCostCenter')}
              leadingIcon="business-outline"
              name={current.name}
              onChange={current.onChange}
              options={parentOptions}
              placeholder={t('organizationalStructure.selectParent')}
              required={false}
              value={current.value}
            />
          )}
        />
        {field('descriptionAr', t('organizationalStructure.fields.descriptionAr'), { multiline: true })}
        {field('descriptionEn', t('organizationalStructure.fields.descriptionEn'), { multiline: true })}
      </AppFormSection>
    </AppForm>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  form: { gap: 16 },
});
