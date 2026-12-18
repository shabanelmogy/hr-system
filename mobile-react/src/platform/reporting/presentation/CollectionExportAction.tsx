import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { appRoles, permissions, useAuthorization } from '@/src/platform/auth';
import { AppButton, AppIconButton, AppModal, AppText, showToast } from '@/src/shared/components';

import type { CollectionExportRequest } from '../application/tabular-export-use-cases';
import { tabularExportApi } from '../composition/tabular-export';
import { TabularExportError, type TabularFormat } from '../domain/models/tabular-export';

export type CollectionExportSource<T> = Omit<CollectionExportRequest<T>, 'format' | 'culture' | 'isCurrent'> & {
  /** Changes whenever search, filter or sort criteria change; a running export is then discarded. */
  readonly criteriaKey: string;
};

const superAdminRoles = [appRoles.superAdmin];
const exportPermissions = [permissions.ExportGlobalData];

/** All-filtered Excel/CSV export for global Super Admin collections (web S4-A4a parity). */
export function CollectionExportAction<T>({ source }: { readonly source: CollectionExportSource<T> | null }) {
  const { i18n, t } = useTranslation();
  const { allowed } = useAuthorization({ allowedRoles: superAdminRoles, requiredPermissions: exportPermissions, permissionMode: 'all' });
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<TabularFormat | null>(null);
  const criteria = useRef(source?.criteriaKey);
  const run = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { criteria.current = source?.criteriaKey; }, [source?.criteriaKey]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const start = useCallback(async (format: TabularFormat) => {
    if (!source || !allowed || pending) return;
    const token = ++run.current;
    const key = source.criteriaKey;
    const isCurrent = () => mounted.current && run.current === token && criteria.current === key;
    setPending(format);
    try {
      await tabularExportApi.exportCollection({ ...source, format, culture: i18n.language === 'ar' ? 'ar' : 'en', isCurrent });
      if (!isCurrent()) return;
      setOpen(false);
      showToast.success(t('collectionExport.completed'));
    } catch (error) {
      if (!isCurrent()) return;
      showToast.error(error, t(error instanceof TabularExportError ? `collectionExport.${error.reason}` : 'collectionExport.failed'));
    } finally {
      if (mounted.current && run.current === token) setPending(null);
    }
  }, [allowed, i18n.language, pending, source, t]);

  if (!allowed || !source) return null;
  return <>
    <AppIconButton icon="download-outline" label={t('collectionExport.title')} onPress={() => setOpen(true)} />
    <AppModal
      closeDisabled={pending !== null}
      icon="download-outline"
      onClose={() => { run.current++; setPending(null); setOpen(false); }}
      title={t('collectionExport.title')}
      visible={open}
    >
      <View style={styles.body}>
        <AppText color="muted" variant="bodySmall">{t('collectionExport.description')}</AppText>
        <AppButton disabled={pending !== null} icon="grid-outline" loading={pending === 'xlsx'} onPress={() => void start('xlsx')} variant="primary">{t('collectionExport.excel')}</AppButton>
        <AppButton disabled={pending !== null} icon="document-text-outline" loading={pending === 'csv'} onPress={() => void start('csv')} variant="outline">{t('collectionExport.csv')}</AppButton>
      </View>
    </AppModal>
  </>;
}

const styles = StyleSheet.create({ body: { gap: 12 } });
