import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppFilterFormButton, AppSelectField } from '@/src/shared/components';

import type {
  CompanyLocalizationLanguage,
  CompanyLocalizationSource,
  CompanyLocalizationStatus,
} from '../../domain/models/company-localization';

export interface CompanyLocalizationFilterValues {
  source: string;
  baseLanguage: CompanyLocalizationLanguage;
  targetLanguage: CompanyLocalizationLanguage;
  status: CompanyLocalizationStatus;
}

interface CompanyLocalizationFilterButtonProps {
  values: CompanyLocalizationFilterValues;
  sources: readonly CompanyLocalizationSource[];
  onApply: (values: CompanyLocalizationFilterValues) => void;
}

/** Source, languages and status in one filter dialog beside the search field (Countries pattern). */
export function CompanyLocalizationFilterButton({ values, sources, onApply }: CompanyLocalizationFilterButtonProps) {
  const { t } = useTranslation();
  const defaults: CompanyLocalizationFilterValues = {
    source: sources.find((source) => source.client === 'mobile')?.id || sources[0]?.id || '',
    baseLanguage: 'en',
    targetLanguage: 'ar',
    status: 'all',
  };
  const [draft, setDraft] = useState<CompanyLocalizationFilterValues>(values);
  const differs = (value: CompanyLocalizationFilterValues) => (Object.keys(defaults) as (keyof CompanyLocalizationFilterValues)[])
    .filter((key) => value[key] !== defaults[key]).length;
  const languageOptions = [
    { value: 'en', label: t('companyLocalizations.english'), icon: 'language-outline' as const },
    { value: 'ar', label: t('companyLocalizations.arabic'), icon: 'language-outline' as const },
  ];

  return (
    <AppFilterFormButton
      activeCount={differs(values)}
      buttonLabel={t('companyLocalizations.filters')}
      clearDisabled={differs(draft) === 0}
      description={t('companyLocalizations.filterOptionsDescription')}
      modalTitle={t('companyLocalizations.filterOptions')}
      onApply={() => onApply(draft)}
      onClear={() => setDraft(defaults)}
      onOpen={() => setDraft(values)}>
      <AppSelectField
        allowWhenReadOnly
        label={t('companyLocalizations.source')}
        onChange={(value) => setDraft((current) => ({ ...current, source: String(value) }))}
        options={sources.map((source) => ({
          value: source.id,
          label: source.namespace,
          icon: source.client === 'mobile' ? 'phone-portrait-outline' as const : 'desktop-outline' as const,
        }))}
        value={draft.source}
      />
      <AppSelectField
        allowWhenReadOnly
        label={t('companyLocalizations.baseLanguage')}
        onChange={(value) => setDraft((current) => ({ ...current, baseLanguage: value as CompanyLocalizationLanguage }))}
        options={languageOptions}
        value={draft.baseLanguage}
      />
      <AppSelectField
        allowWhenReadOnly
        label={t('companyLocalizations.targetLanguage')}
        onChange={(value) => setDraft((current) => ({ ...current, targetLanguage: value as CompanyLocalizationLanguage }))}
        options={languageOptions}
        value={draft.targetLanguage}
      />
      <AppSelectField
        allowWhenReadOnly
        label={t('companyLocalizations.status')}
        onChange={(value) => setDraft((current) => ({ ...current, status: value as CompanyLocalizationStatus }))}
        options={[
          { value: 'all', label: t('companyLocalizations.all'), icon: 'apps-outline' },
          { value: 'missing', label: t('companyLocalizations.missing'), icon: 'remove-circle-outline' },
          { value: 'customized', label: t('companyLocalizations.customized'), icon: 'checkmark-circle-outline' },
        ]}
        value={draft.status}
      />
    </AppFilterFormButton>
  );
}
