import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppFilterFormButton, AppSelectField, type AppSelectOption } from '@/src/shared/components';

import { auditActions, type AuditAction, type AuditTrailModuleFilter } from '../../domain/models/audit-trail';
import { actionLabel, entityLabel, moduleLabel } from './audit-trail-format';

export interface AuditTrailFilterValues {
  moduleCode: string;
  entityName: string;
  action: AuditAction | '';
}

export const emptyAuditTrailFilters: AuditTrailFilterValues = { moduleCode: '', entityName: '', action: '' };

interface AuditTrailFilterButtonProps {
  values: AuditTrailFilterValues;
  modules: readonly AuditTrailModuleFilter[];
  onApply: (values: AuditTrailFilterValues) => void;
}

/** Filter trigger beside the search field (same pattern as Countries); edits apply together. */
export function AuditTrailFilterButton({ values, modules, onApply }: AuditTrailFilterButtonProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<AuditTrailFilterValues>(values);
  const activeCount = Number(Boolean(values.moduleCode)) + Number(Boolean(values.entityName)) + Number(Boolean(values.action));

  const moduleOptions = useMemo<AppSelectOption<string>[]>(() => [
    { value: '', label: t('auditLog.all'), icon: 'apps-outline' },
    ...modules.map((module) => ({ value: module.moduleCode, label: moduleLabel(t, module.moduleCode), icon: 'cube-outline' as const })),
  ], [modules, t]);
  const entityOptions = useMemo<AppSelectOption<string>[]>(() => {
    const source = draft.moduleCode ? modules.filter((module) => module.moduleCode === draft.moduleCode) : modules;
    const names = [...new Set(source.flatMap((module) => module.entityNames))].sort();
    return [
      { value: '', label: t('auditLog.all'), icon: 'list-outline' },
      ...names.map((name) => ({ value: name, label: entityLabel(t, name), icon: 'document-text-outline' as const })),
    ];
  }, [draft.moduleCode, modules, t]);
  const actionOptions = useMemo<AppSelectOption<string>[]>(() => [
    { value: '', label: t('auditLog.all'), icon: 'layers-outline' },
    ...auditActions.map((value) => ({ value, label: actionLabel(t, value), icon: 'flash-outline' as const })),
  ], [t]);

  return (
    <AppFilterFormButton
      activeCount={activeCount}
      buttonLabel={t('auditLog.filters')}
      clearDisabled={!draft.moduleCode && !draft.entityName && !draft.action}
      description={t('auditLog.filterOptionsDescription')}
      modalTitle={t('auditLog.filterOptions')}
      onApply={() => onApply(draft)}
      onClear={() => setDraft(emptyAuditTrailFilters)}
      onOpen={() => setDraft(values)}>
      <AppSelectField
        allowWhenReadOnly
        label={t('auditLog.module')}
        leadingIcon="cube-outline"
        onChange={(value) => setDraft((current) => ({ ...current, moduleCode: String(value), entityName: '' }))}
        options={moduleOptions}
        value={draft.moduleCode}
      />
      <AppSelectField
        allowWhenReadOnly
        label={t('auditLog.recordType')}
        leadingIcon="document-text-outline"
        onChange={(value) => setDraft((current) => ({ ...current, entityName: String(value) }))}
        options={entityOptions}
        searchable
        value={draft.entityName}
      />
      <AppSelectField
        allowWhenReadOnly
        label={t('auditLog.action')}
        leadingIcon="flash-outline"
        onChange={(value) => setDraft((current) => ({ ...current, action: value as AuditAction | '' }))}
        options={actionOptions}
        value={draft.action}
      />
    </AppFilterFormButton>
  );
}
