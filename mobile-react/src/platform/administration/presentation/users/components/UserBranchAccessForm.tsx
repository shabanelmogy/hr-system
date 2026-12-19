import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/src/core/api';
import { useAppReadOnly } from '@/src/shared/contexts/AppReadOnlyContext';
import {
  AppButton,
  AppForm,
  AppFormSection,
  AppMultiSelectField,
  AppSegmentedControl,
  AppStateView,
  AppText,
  DiscardChangesDialog,
  useDiscardChanges,
  showToast,
} from '@/src/shared/components';
import type {
  UserBranchAccess,
  UserBranchAccessMode,
} from '../../../domain/models/administration';

interface Props {
  canEdit: boolean;
  loading: boolean;
  error: unknown;
  onClose: () => void;
  onReload: () => Promise<UserBranchAccess | undefined>;
  onSave: (
    mode: UserBranchAccessMode,
    branchIds: number[],
    expectedRevision: number,
  ) => Promise<void>;
  value: UserBranchAccess | undefined;
  visible: boolean;
}

export function UserBranchAccessForm({
  canEdit,
  error,
  loading,
  onClose,
  onReload,
  onSave,
  value,
  visible,
}: Props) {
  const { t, i18n } = useTranslation();
  const isAr = Boolean((i18n?.resolvedLanguage ?? i18n?.language ?? '').startsWith('ar'));
  const { isReadOnly } = useAppReadOnly();
  const [reloadedBaseline, setReloadedBaseline] = useState<UserBranchAccess | null>(null);
  const [draftMode, setDraftMode] = useState<UserBranchAccessMode | null>(null);
  const [draftBranchIds, setDraftBranchIds] = useState<number[] | null>(null);
  const [validationError, setValidationError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const baseline = reloadedBaseline ?? value ?? null;
  const mode: UserBranchAccessMode = draftMode ?? baseline?.mode ?? 'AllBranches';
  const selectedBranchIds = draftBranchIds ?? baseline?.selectedBranchIds ?? [];

  const busy = loading || submitting;
  const editable = canEdit && !isReadOnly && !busy;
  const isDirty = Boolean(
    baseline &&
      (mode !== baseline.mode ||
        [...selectedBranchIds].sort((a, b) => a - b).join(',') !==
          [...baseline.selectedBranchIds].sort((a, b) => a - b).join(',')),
  );

  const reload = async () => {
    try {
      const latest = await onReload();
      if (!latest) return;
      setReloadedBaseline(latest);
      setDraftMode(null);
      setDraftBranchIds(null);
      setConflict(false);
      setSaveError(undefined);
      setValidationError(undefined);
    } catch (cause) {
      showToast.error(cause, t('userBranchAccess.loadFailed'));
    }
  };

  const discard = useDiscardChanges({
    active: visible,
    busy,
    isDirty,
    onDiscard: () => {
      void reload();
    },
  });

  const handleSave = async () => {
    if (!canEdit || isReadOnly || loading || !baseline) return;
    setSaveError(undefined);
    setConflict(false);

    const normalizedIds =
      mode === 'SelectedBranches'
        ? [...new Set(selectedBranchIds)].sort((a, b) => a - b)
        : [];
    if (mode === 'SelectedBranches' && normalizedIds.length === 0) {
      setValidationError(t('userBranchAccess.branchesRequired'));
      return;
    }

    setValidationError(undefined);
    setSubmitting(true);
    try {
      await onSave(mode, normalizedIds, baseline.revision);
      showToast.success(t('userBranchAccess.saved'));
      onClose();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        setConflict(true);
        setSaveError(t('userBranchAccess.conflict'));
      } else {
        setSaveError(t('userBranchAccess.saveFailed'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const branchOptions = (value?.availableBranches ?? []).map((branch) => ({
    value: branch.branchId,
    label: `${branch.code} — ${isAr ? branch.nameAr : branch.nameEn}`,
    disabled: !branch.isActive,
  }));

  const modeOptions = [
    { value: 'AllBranches', label: t('userBranchAccess.allBranches') },
    { value: 'SelectedBranches', label: t('userBranchAccess.selectedBranches') },
  ];

  return (
    <>
      <AppForm
        cancelLabel={t('common.cancel')}
        icon="git-branch-outline"
        isDirty={isDirty}
        onCancel={onClose}
        onSubmit={
          canEdit && !isReadOnly
            ? () => {
                void handleSave();
              }
            : undefined
        }
        serverError={saveError}
        submitDisabled={!value}
        submitLabel={t('common.save')}
        submitting={busy}
        subtitle={
          value
            ? `${value.userName} — ${t('userBranchAccess.subtitle')}`
            : t('userBranchAccess.subtitle')
        }
        title={t('userBranchAccess.title')}
        visible={visible}
      >
        {loading && !value ? (
          <AppStateView message={t('common.loading')} state="loading" />
        ) : error && !value ? (
          <AppStateView
            message={t('userBranchAccess.loadFailed')}
            onRetry={() => {
              void reload();
            }}
            state="error"
          />
        ) : value ? (
          <View style={styles.content}>
            {saveError ? (
              <View style={styles.alert}>
                <AppText variant="bodySmall">{saveError}</AppText>
                {conflict ? (
                  <AppButton
                    disabled={busy}
                    icon="refresh-outline"
                    onPress={() => {
                      void reload();
                    }}
                    variant="outline"
                  >
                    {t('userBranchAccess.reload')}
                  </AppButton>
                ) : null}
              </View>
            ) : null}
            <AppFormSection
              description={t('userBranchAccess.subtitle')}
              icon="git-branch-outline"
              title={t('userBranchAccess.mode')}
            >
              <AppSegmentedControl
                disabled={!editable}
                label={t('userBranchAccess.mode')}
                onChange={(next) => {
                  if (next === 'AllBranches' || next === 'SelectedBranches') {
                    setDraftMode(next);
                    if (next === 'AllBranches') setValidationError(undefined);
                  }
                }}
                options={modeOptions}
                value={mode}
              />
            </AppFormSection>
            {mode === 'SelectedBranches' ? (
              <AppFormSection
                description={t('userBranchAccess.nullBranchNotice')}
                icon="business-outline"
                title={t('userBranchAccess.branches')}
              >
                {branchOptions.length === 0 ? (
                  <AppText variant="bodySmall">{t('userBranchAccess.noBranches')}</AppText>
                ) : (
                  <AppMultiSelectField
                    disabled={!editable}
                    error={validationError}
                    label={t('userBranchAccess.branches')}
                    leadingIcon="business-outline"
                    name="branchIds"
                    onChange={(values) => {
                      const ids = values
                        .map((item) => (typeof item === 'number' ? item : Number(item)))
                        .filter((id) => Number.isInteger(id) && id > 0);
                      setDraftBranchIds(ids);
                      if (ids.length > 0) setValidationError(undefined);
                    }}
                    options={branchOptions}
                    placeholder={t('userBranchAccess.branches')}
                    required
                    values={selectedBranchIds}
                  />
                )}
              </AppFormSection>
            ) : null}
          </View>
        ) : null}
      </AppForm>
      <DiscardChangesDialog
        loading={busy}
        onCancel={discard.keepEditing}
        onDiscard={discard.discard}
        visible={discard.dialogVisible}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  alert: {
    gap: 8,
    padding: 12,
    borderRadius: 8,
  },
});
