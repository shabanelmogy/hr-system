import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { toFormErrorMap, useZodForm } from '@/src/core/validation';
import { AppForm, AppTextField, showToast } from '@/src/shared/components';

interface ArchiveManagedUserFormProps {
  loading: boolean;
  name: string;
  onClose: () => void;
  onSave: (reason: string) => Promise<void>;
}

const reasonLimit = 1000;

export function ArchiveManagedUserForm({ loading, name, onClose, onSave }: ArchiveManagedUserFormProps) {
  const { t } = useTranslation();
  const [focusErrorRequestId, setFocusErrorRequestId] = useState(0);
  const schema = z.object({
    reason: z.string().trim().min(1, t('userManagement.archiveReasonRequired')).max(reasonLimit),
  });
  const { control, clearErrors, handleSubmit, formState } = useZodForm(schema, {
    defaultValues: { reason: '' },
  });
  const submitting = loading || formState.isSubmitting;
  const submit = handleSubmit(
    async ({ reason }) => {
      try {
        await onSave(reason);
      } catch (error) {
        showToast.error(error, t('userManagement.archiveFailed'));
      }
    },
    () => setFocusErrorRequestId((value) => value + 1),
  );

  return (
    <AppForm
      errors={toFormErrorMap(formState.errors)}
      focusErrorRequestId={focusErrorRequestId}
      icon="archive-outline"
      isDirty={formState.isDirty}
      onCancel={onClose}
      onClearFieldError={() => clearErrors('reason')}
      onSubmit={submit}
      presentation="dialog"
      submitLabel={t('userManagement.archiveUser')}
      submitting={submitting}
      subtitle={t('userManagement.archiveDescription', { name })}
      title={t('userManagement.archiveUser')}>
      <Controller
        control={control}
        name="reason"
        render={({ field }) => (
          <AppTextField
            editable={!submitting}
            label={t('userManagement.archiveReason')}
            maxLength={reasonLimit}
            multiline
            name={field.name}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            required
            value={field.value}
          />
        )}
      />
    </AppForm>
  );
}
