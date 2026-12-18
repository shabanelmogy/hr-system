import { useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAppTheme } from '@/src/core/theme';
import { CollectionExportAction, type CollectionExportSource } from '@/src/platform/reporting';
import {
  AppButton,
  AppDataTable,
  type AppDataTableColumn,
  AppListScreen,
  AppScreen,
  AppStateView,
  AppText,
} from '@/src/shared/components';

import { auditTrailItemKey, type AuditTrailItem, type AuditTrailQuery } from '../../domain/models/audit-trail';
import { AuditActionBadge } from '../components/AuditActionBadge';
import { AuditTrailDetailsModal } from '../components/AuditTrailDetailsModal';
import { AuditTrailEntryCard } from '../components/AuditTrailEntryCard';
import {
  AuditTrailFilterButton,
  emptyAuditTrailFilters,
  type AuditTrailFilterValues,
} from '../components/AuditTrailFilterButton';
import { actionLabel, entityLabel, moduleLabel } from '../components/audit-trail-format';
import { useAuditTrailFilters, useAuditTrailList, useAuditTrailPageReader } from '../queries/use-audit-trail';

type AuditView = 'table' | 'cards';

/** Every create, change, delete and restore in the system, newest first (table or cards). */
export function AuditTrailScreen() {
  const { i18n, t } = useTranslation();
  const { theme } = useAppTheme();
  const [filters, setFilters] = useState<AuditTrailFilterValues>(emptyAuditTrailFilters);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AuditTrailItem | null>(null);
  const filterOptions = useAuditTrailFilters();
  const modules = useMemo(() => filterOptions.data ?? [], [filterOptions.data]);

  const query = useMemo<AuditTrailQuery>(() => ({
    moduleCode: filters.moduleCode || undefined,
    entityName: filters.entityName || undefined,
    action: filters.action || undefined,
    pageSize: 30,
  }), [filters]);
  const list = useAuditTrailList(query);
  const readAuditPage = useAuditTrailPageReader();
  const exportSource = useMemo<CollectionExportSource<AuditTrailItem>>(() => ({
    fileName: 'audit-trail',
    criteriaKey: JSON.stringify(query),
    columns: [
      { key: 'occurredOn', header: t('auditLog.occurredOn'), value: (item) => formatDateTime(item.occurredOn, i18n.language) },
      { key: 'module', header: t('auditLog.module'), value: (item) => moduleLabel(t, item.moduleCode) },
      { key: 'recordType', header: t('auditLog.recordType'), value: (item) => entityLabel(t, item.entityName) },
      { key: 'record', header: t('auditLog.record'), value: (item) => item.entityDisplay ?? item.entityKey },
      { key: 'action', header: t('auditLog.action'), value: (item) => actionLabel(t, item.action) },
      { key: 'user', header: t('auditLog.user'), value: (item) => item.userName ?? t('auditLog.system') },
      { key: 'changes', header: t('auditLog.changes'), value: (item) => item.changeCount },
    ],
    rowId: auditTrailItemKey,
    readCursor: async (cursor) => {
      const page = await readAuditPage({ ...query, pageSize: 100 }, cursor);
      return { rows: page.items, nextCursor: page.nextCursor };
    },
  }), [i18n.language, query, readAuditPage, t]);

  const loaded = useMemo(() => list.data?.pages.flatMap((page) => page.items) ?? [], [list.data]);
  // The server filters by module, record type and action; search narrows the entries already loaded.
  const items = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return loaded;
    return loaded.filter((item) => [
      item.entityDisplay, item.entityKey, item.userName, moduleLabel(t, item.moduleCode),
      entityLabel(t, item.entityName), actionLabel(t, item.action),
    ].some((value) => value?.toLocaleLowerCase().includes(term)));
  }, [loaded, search, t]);

  const columns = useMemo<AppDataTableColumn<AuditTrailItem>[]>(() => [
    { id: 'occurredOn', header: t('auditLog.occurredOn'), width: 150, render: (item) => <AppText variant="bodySmall">{formatDateTime(item.occurredOn, i18n.language)}</AppText> },
    { id: 'action', header: t('auditLog.action'), width: 110, align: 'center', render: (item) => <AuditActionBadge action={item.action} /> },
    { id: 'recordType', header: t('auditLog.recordType'), width: 150, render: (item) => <AppText variant="bodySmall" weight="700">{entityLabel(t, item.entityName)}</AppText> },
    { id: 'record', header: t('auditLog.record'), width: 170, render: (item) => <AppText numberOfLines={2} variant="bodySmall">{item.entityDisplay ?? item.entityKey}</AppText> },
    { id: 'module', header: t('auditLog.module'), width: 130, render: (item) => <AppText variant="bodySmall">{moduleLabel(t, item.moduleCode)}</AppText> },
    { id: 'user', header: t('auditLog.user'), width: 140, render: (item) => <AppText variant="bodySmall">{item.userName ?? t('auditLog.system')}</AppText> },
    { id: 'changes', header: t('auditLog.changes'), width: 90, align: 'center', render: (item) => <AppText variant="bodySmall">{item.changeCount}</AppText> },
  ], [i18n.language, t]);

  if (list.isLoading) {
    return <AppScreen edges={['left', 'right', 'bottom']}><AppStateView message={t('feedback.loading')} state="loading" /></AppScreen>;
  }
  if (list.error) {
    return <AppScreen edges={['left', 'right', 'bottom']}><AppStateView message={t('auditLog.loadError')} onRetry={() => void list.refetch()} state="error" /></AppScreen>;
  }

  return (
    <AppScreen
      contentContainerStyle={styles.screen}
      edges={['left', 'right', 'bottom']}
      refreshControl={(
        <RefreshControl
          colors={[theme.colors.primary]}
          onRefresh={() => void list.refetch()}
          refreshing={list.isRefetching && !list.isFetchingNextPage}
          tintColor={theme.colors.primary}
        />
      )}>
      <AppListScreen<AuditTrailItem, AuditView>
        belowViews={list.hasNextPage ? (
          <AppButton loading={list.isFetchingNextPage} onPress={() => void list.fetchNextPage()} variant="outline">
            {t('auditLog.loadMore')}
          </AppButton>
        ) : null}
        defaultView="table"
        emptyContent={<AppStateView message={t('auditLog.noEntries')} state="empty" />}
        fillViewSelector
        filterControl={<AuditTrailFilterButton modules={modules} onApply={setFilters} values={filters} />}
        isFetching={list.isFetching && !list.isFetchingNextPage}
        items={items}
        onSearchChange={setSearch}
        searchActions={<View style={styles.searchActions}><CollectionExportAction source={exportSource} /></View>}
        searchPlaceholder={t('auditLog.search')}
        searchValue={search}
        showResultCount={false}
        showViewLabels
        views={[
          {
            value: 'table',
            icon: 'grid-outline',
            label: t('multiView.table'),
            paginate: false,
            render: (rows) => <AppDataTable columns={columns} getRowKey={auditTrailItemKey} onRowPress={setSelected} rows={rows} showPagination={false} />,
          },
          {
            value: 'cards',
            icon: 'albums-outline',
            label: t('multiView.cards'),
            paginate: false,
            getItemKey: auditTrailItemKey,
            render: (rows) => <View style={styles.cards}>{rows.map((item) => <AuditTrailEntryCard item={item} key={auditTrailItemKey(item)} onPress={setSelected} />)}</View>,
          },
        ]}
      />
      <AuditTrailDetailsModal item={selected} onClose={() => setSelected(null)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12, paddingVertical: 8 },
  searchActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cards: { gap: 12 },
});

function formatDateTime(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
