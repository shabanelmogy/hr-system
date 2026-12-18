import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/src/core/api';
import { useOfflineReadPreferences } from '@/src/core/preferences';
import { useAppTheme } from '@/src/core/theme';
import { permissions, useAuthorization } from '@/src/platform/auth';
import { CollectionExportAction, type CollectionExportSource, useManagedReportAvailability } from '@/src/platform/reporting';
import { useOfflineOperationsPolicy } from '@/src/platform/offline-operations';
import { useAppReadOnly } from '@/src/shared/contexts/AppReadOnlyContext';
import { toApiPageNumber, useServerListState } from '@/src/shared/listing';
import {
  AppButton,
  AppDataTable,
  type AppDataTableFlash,
  type AppDataTableColumn,
  AppIconButton,
  AppListScreen,
  AppScreen,
  AppStateView,
  AppStatusBadge,
  AppText,
  ConfirmationDialog,
  showToast,
} from '@/src/shared/components';
import { CountryCard } from '../components/CountryCard';
import { CountriesChartView } from '../components/CountriesChartView';
import { CountryFilterButton } from '../components/CountryFilterButton';
import { CountryForm } from '../components/CountryForm';
import { CountryReportView } from '../components/CountryReportView';
import { CountryImportView } from '../components/import-data/CountryImportView';
import {
  useArchiveCountry,
  useBulkArchiveCountries,
  useCountries,
  useCountryPageReader,
  useRestoreCountry,
  useSaveCountry,
} from '../queries/use-countries';
import type { Country, CountryFilters, CountryRequest, CountrySearchField, CountrySearchOperator, CountrySortColumn } from '../../domain/models/country';

type FormMode = 'create' | 'edit' | 'view';
type PendingAction = { kind: 'archive'; country: Country } | { kind: 'bulk' } | null;

const initialFilters: CountryFilters = { status: 'active' };

export function CountriesScreen() {
  const { i18n, t } = useTranslation();
  const { theme } = useAppTheme();
  const offlinePreferences = useOfflineReadPreferences();
  const offlinePolicy = useOfflineOperationsPolicy();
  const { isReadOnly, notifyBlockedAction } = useAppReadOnly();
  const { allowed: isCreateAuthorized } = useAuthorization({ allowSuperAdmin: true, requiredPermissions: [permissions.CreateCountries] });
  const { allowed: isEditAuthorized } = useAuthorization({ allowSuperAdmin: true, requiredPermissions: [permissions.EditCountries] });
  const { allowed: isArchiveAuthorized } = useAuthorization({ allowSuperAdmin: true, requiredPermissions: [permissions.ArchiveCountries] });
  const { allowed: isRestoreAuthorized } = useAuthorization({ allowSuperAdmin: true, requiredPermissions: [permissions.RestoreCountries] });
  const { allowed: canViewReports } = useManagedReportAvailability('global');
  const canCreate = isCreateAuthorized && !isReadOnly;
  const canEdit = isEditAuthorized && !isReadOnly;
  const canArchive = isArchiveAuthorized && !isReadOnly;
  const canRestore = isRestoreAuthorized && !isReadOnly;
  const list = useServerListState<CountrySortColumn, CountryFilters>({ initialFilters, initialPageSize: 5, initialSort: { columnId: 'createdOn', direction: 'descending' } });
  const [searchField, setSearchField] = useState<CountrySearchField>('all');
  const [searchOperator, setSearchOperator] = useState<CountrySearchOperator>('contains');
  const listSort = list.state.sort;
  const countryCriteria = useMemo(() => ({
    search: list.state.search, searchField, searchOperator, status: list.state.filters.status,
    sortBy: listSort?.columnId ?? 'nameEn', sortDirection: listSort?.direction === 'descending' ? 'desc' as const : 'asc' as const,
  }), [list.state.filters.status, list.state.search, listSort, searchField, searchOperator]);
  const countriesQuery = useCountries({ pageNumber: toApiPageNumber(list.state.page), pageSize: list.state.pageSize, ...countryCriteria });
  const readCountryPage = useCountryPageReader();
  const countryCriteriaKey = JSON.stringify(countryCriteria);
  const saveMutation = useSaveCountry();
  const archiveMutation = useArchiveCountry();
  const restoreMutation = useRestoreCountry();
  const bulkArchiveMutation = useBulkArchiveCountries();
  const [formMode, setFormMode] = useState<FormMode>('view');
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [flash, setFlash] = useState<AppDataTableFlash>();
  const countryPage = countriesQuery.data?.value;
  const rows = countryPage?.items ?? [];
  const setListSearchInput = list.setSearchInput;
  const setListPage = list.setPage;
  const setListPageSize = list.setPageSize;
  const setListFilters = list.setFilters;
  const setListSort = list.setSort;
  const listFilters = list.state.filters;

  const clearBulkSelection = useCallback(() => {
    setSelectedIds([]);
    setPendingAction((current) => current?.kind === 'bulk' ? null : current);
  }, []);
  const changeSearch = useCallback((value: string) => {
    clearBulkSelection();
    setListSearchInput(value);
  }, [clearBulkSelection, setListSearchInput]);
  const changePage = useCallback((page: number) => {
    clearBulkSelection();
    setListPage(page);
  }, [clearBulkSelection, setListPage]);
  const changePageSize = useCallback((pageSize: number) => {
    clearBulkSelection();
    setListPageSize(pageSize);
  }, [clearBulkSelection, setListPageSize]);
  const applyFilters = useCallback((next: { field: CountrySearchField; operator: CountrySearchOperator; status: CountryFilters['status'] }) => {
    clearBulkSelection();
    setSearchField(next.field);
    setSearchOperator(next.operator);
    setListFilters({
      ...listFilters,
      status: next.status,
    });
    setListPage(0);
  }, [clearBulkSelection, listFilters, setListFilters, setListPage]);
  const changeSort = useCallback((sort: { columnId: string; direction: 'ascending' | 'descending' } | null) => {
    clearBulkSelection();
    setListSort(sort ? {
      columnId: sort.columnId as CountrySortColumn,
      direction: sort.direction,
    } : null);
  }, [clearBulkSelection, setListSort]);

  const openForm = useCallback((mode: FormMode, country: Country | null) => {
    if (mode !== 'view' && isReadOnly) {
      notifyBlockedAction();
      return;
    }
    setFormMode(mode); setSelectedCountry(country);
  }, [isReadOnly, notifyBlockedAction]);
  const closeForm = useCallback(() => {
    setSelectedCountry(null);
    setFormMode('view');
  }, []);
  const toggleSelection = useCallback((country: Country) => {
    setSelectedIds((ids) => ids.includes(country.id) ? ids.filter((id) => id !== country.id) : [...ids, country.id]);
  }, []);
  const save = useCallback(async (request: CountryRequest) => {
    if (isReadOnly) {
      notifyBlockedAction();
      return;
    }
    const authorized = formMode === 'edit' ? isEditAuthorized : isCreateAuthorized;
    if (!authorized) return;
    try {
      const editingId = formMode === 'edit' ? selectedCountry?.id ?? null : null;
      await saveMutation.mutateAsync({ id: editingId, request });
      if (editingId !== null) {
        setFlash((current) => ({ rowKey: editingId, token: (typeof current?.token === 'number' ? current.token : 0) + 1 }));
      }
      closeForm();
      showToast.success(t('countries.saved'));
    } catch (error) {
      showToast.error(error, t('countries.saveFailed'));
    }
  }, [closeForm, formMode, isCreateAuthorized, isEditAuthorized, isReadOnly, notifyBlockedAction, saveMutation, selectedCountry, t]);
  const restore = useCallback(async (country: Country) => {
    if (isReadOnly) {
      notifyBlockedAction();
      return;
    }
    if (!isRestoreAuthorized) return;
    try { await restoreMutation.mutateAsync(country.id); showToast.success(t('countries.restored')); }
    catch (error) { showToast.error(error, t('countries.restoreFailed')); }
  }, [isReadOnly, isRestoreAuthorized, notifyBlockedAction, restoreMutation, t]);
  const confirmAction = useCallback(async () => {
    if (!pendingAction) return;
    if (isReadOnly) {
      notifyBlockedAction();
      return;
    }
    if (!isArchiveAuthorized) return;
    try {
      if (pendingAction.kind === 'bulk') {
        const result = await bulkArchiveMutation.mutateAsync(selectedIds);
        setSelectedIds([]);
        showToast.success(t('countries.bulkArchived', { count: result.archivedCount }));
      } else {
        await archiveMutation.mutateAsync(pendingAction.country.id);
        setSelectedIds((ids) => ids.filter((id) => id !== pendingAction.country.id));
        showToast.success(t('countries.archivedSuccess'));
      }
      setPendingAction(null);
    } catch (error) { showToast.error(error, t('countries.archiveFailed')); }
  }, [archiveMutation, bulkArchiveMutation, isArchiveAuthorized, isReadOnly, notifyBlockedAction, pendingAction, selectedIds, t]);

  const columns = useMemo<AppDataTableColumn<Country>[]>(() => [
    { id: 'nameEn', header: t('countries.nameEn'), width: 170, sortable: true, render: (country) => <AppText variant="bodySmall" weight="700">{country.nameEn}</AppText> },
    { id: 'nameAr', header: t('countries.nameAr'), width: 160, sortable: true, render: (country) => <AppText variant="bodySmall">{country.nameAr}</AppText> },
    { id: 'alpha2Code', header: t('countries.alpha2Code'), width: 90, sortable: true, align: 'center', render: (country) => <AppText variant="bodySmall">{country.alpha2Code ?? '—'}</AppText> },
    { id: 'currencyCode', header: t('countries.currencyCode'), width: 110, sortable: true, align: 'center', render: (country) => <AppText variant="bodySmall">{country.currencyCode ?? '—'}</AppText> },
    { id: 'states', header: t('countries.states'), width: 92, align: 'center', render: (country) => <AppText variant="bodySmall">{country.statesCount}</AppText> },
    { id: 'createdOn', header: t('countries.createdOn'), width: 135, sortable: true, render: (country) => <AppText variant="bodySmall">{formatDate(country.createdOn, i18n.language)}</AppText> },
    { id: 'status', header: t('countries.status'), width: 110, align: 'center', render: (country) => <AppStatusBadge color={country.isDeleted ? theme.colors.warning : theme.colors.success} label={t(country.isDeleted ? 'countries.archived' : 'countries.active')} /> },
    { id: 'actions', header: t('countries.actions'), width: 190, align: 'center', render: (country) => <View style={styles.tableActions}>
      <AppIconButton icon="eye-outline" label={t('countries.viewCountry')} onPress={() => openForm('view', country)} />
      {canEdit && !country.isDeleted ? <AppIconButton icon="create-outline" label={t('countries.editCountry')} onPress={() => openForm('edit', country)} /> : null}
      {!country.isDeleted && canArchive ? <AppIconButton icon="archive-outline" label={t('countries.archive')} onPress={() => setPendingAction({ kind: 'archive', country })} /> : null}
      {country.isDeleted && canRestore ? <AppIconButton icon="refresh-outline" label={t('countries.restore')} onPress={() => void restore(country)} /> : null}
    </View> },
  ], [canArchive, canEdit, canRestore, i18n.language, openForm, restore, t, theme.colors.success, theme.colors.warning]);
  const exportSource = useMemo<CollectionExportSource<Country>>(() => {
    const criteria = countryCriteria;
    return {
      fileName: 'countries',
      criteriaKey: countryCriteriaKey,
      columns: [
        { key: 'nameEn', header: t('countries.nameEn'), value: (country) => country.nameEn },
        { key: 'nameAr', header: t('countries.nameAr'), value: (country) => country.nameAr },
        { key: 'alpha2Code', header: t('countries.alpha2Code'), value: (country) => country.alpha2Code ?? null },
        { key: 'currencyCode', header: t('countries.currencyCode'), value: (country) => country.currencyCode ?? null },
        { key: 'states', header: t('countries.states'), value: (country) => country.statesCount },
        { key: 'createdOn', header: t('countries.createdOn'), value: (country) => formatDate(country.createdOn, i18n.language) },
        { key: 'status', header: t('countries.status'), value: (country) => t(country.isDeleted ? 'countries.archived' : 'countries.active') },
      ],
      rowId: (country) => country.id,
      readPage: async (page) => {
        const result = await readCountryPage({ ...criteria, pageNumber: page, pageSize: 100 });
        return { rows: result.value.items, total: result.value.metaData.totalCount };
      },
    };
  }, [countryCriteria, countryCriteriaKey, i18n.language, readCountryPage, t]);
  if (!offlinePreferences.loaded || !offlinePolicy.loaded || countriesQuery.isLoading) {
    return <AppScreen edges={['left', 'right', 'bottom']}><AppStateView state="loading" /></AppScreen>;
  }
  if (countriesQuery.error) {
    return <AppScreen edges={['left', 'right', 'bottom']}><AppStateView message={errorMessage(countriesQuery.error, t('countries.loadFailed'))} onRetry={() => void countriesQuery.refetch()} state="error" /></AppScreen>;
  }

  return <AppScreen contentContainerStyle={styles.screen} edges={['left', 'right', 'bottom']} refreshControl={<RefreshControl colors={[theme.colors.primary]} onRefresh={() => void countriesQuery.refetch()} refreshing={countriesQuery.isRefetching} tintColor={theme.colors.primary} />}>
    <AppListScreen<Country, 'table' | 'cards' | 'chart' | 'report' | 'import'>
      aboveViews={selectedIds.length > 0 && canArchive ? <AppButton icon="archive-outline" onPress={() => setPendingAction({ kind: 'bulk' })} variant="outline">{t('countries.archiveSelected', { count: selectedIds.length })}</AppButton> : null}
      defaultView="table" emptyContent={<AppStateView message={t('countries.empty')} state="empty" />}
      fillViewSelector
      filterControl={<CountryFilterButton field={searchField} onApply={applyFilters} operator={searchOperator} status={list.state.filters.status} />}
      isFetching={countriesQuery.isFetching}
      items={rows}
      onSearchChange={changeSearch}
      searchPlaceholder={t('countries.search')}
      searchActions={<View style={styles.searchActions}>
        <CollectionExportAction source={exportSource} />
        {canCreate ? <AppIconButton color={theme.colors.onPrimary} icon="add-outline" label={t('countries.addCountry')} onPress={() => openForm('create', null)} size={22} style={({ pressed }) => ({ backgroundColor: theme.colors.primary, opacity: pressed ? 0.75 : 1 })} /> : null}
      </View>}
      searchValue={list.searchInput}
      serverPagination={{ onPageChange: changePage, onPageSizeChange: changePageSize, page: list.state.page, pageSize: list.state.pageSize, pageSizeOptions: [3, 5, 10], totalItems: countryPage?.metaData.totalCount ?? 0 }}
      showResultCount={false}
      showViewLabels
      views={[
        { value: 'table', icon: 'grid-outline', label: t('multiView.table'), defaultPageSize: 5, render: (items) => <AppDataTable columns={columns} flash={flash} getRowKey={(country) => country.id} rowSelection={canArchive ? { getAccessibilityLabel: (country) => t('countries.selectCountry', { name: country.nameEn }), header: t('dataTable.select'), isRowSelectable: (country) => !country.isDeleted, onSelectionChange: (keys) => setSelectedIds(keys.filter((key): key is number => typeof key === 'number')), selectedRowKeys: selectedIds } : undefined} rows={items} showPagination={false} serverState={{ onPageChange: changePage, onPageSizeChange: changePageSize, onSortChange: changeSort, page: list.state.page, pageSize: list.state.pageSize, sort: list.state.sort, totalRows: countryPage?.metaData.totalCount ?? 0 }} /> },
        { value: 'cards', icon: 'albums-outline', label: t('multiView.cards'), defaultPageSize: 3, scrollable: true, render: (items) => <View style={styles.cards}>{items.map((country, index) => <CountryCard active={index === 0} canArchive={canArchive} canEdit={canEdit} canRestore={canRestore} country={country} flash={flash?.rowKey === country.id} flashToken={flash?.token} key={country.id} onArchive={(item) => setPendingAction({ kind: 'archive', country: item })} onEdit={(item) => openForm('edit', item)} onRestore={(item) => void restore(item)} onToggleSelection={toggleSelection} onView={(item) => openForm('view', item)} selected={selectedIds.includes(country.id)} />)}</View> },
        { value: 'chart', icon: 'stats-chart-outline', label: t('countries.chartView'), paginate: false, renderWhenEmpty: true, scrollable: true, render: (items) => <CountriesChartView countries={items} totalCount={countryPage?.metaData.totalCount ?? 0} /> },
        ...(canViewReports ? [{ value: 'report' as const, icon: 'document-text-outline' as const, label: t('countries.reportView'), paginate: false, renderWhenEmpty: true, render: () => <CountryReportView /> }] : []),
        ...(canCreate ? [{ value: 'import' as const, icon: 'cloud-upload-outline' as const, label: t('countries.importView'), paginate: false, renderWhenEmpty: true, scrollable: true, render: () => <CountryImportView /> }] : []),
      ]}
    />
    {selectedCountry || formMode === 'create' ? <CountryForm country={selectedCountry} loading={saveMutation.isPending} mode={formMode} onClose={closeForm} onSave={save} /> : null}
    <ConfirmationDialog confirmLabel={t('countries.archive')} description={t(pendingAction?.kind === 'bulk' ? 'countries.bulkArchiveDescription' : 'countries.archiveDescription', { count: selectedIds.length, name: pendingAction?.kind === 'archive' ? pendingAction.country.nameEn : '' })} loading={archiveMutation.isPending || bulkArchiveMutation.isPending} onCancel={() => setPendingAction(null)} onConfirm={() => void confirmAction()} title={t(pendingAction?.kind === 'bulk' ? 'countries.bulkArchiveTitle' : 'countries.archiveTitle')} tone="warning" visible={pendingAction !== null} />
  </AppScreen>;
}
function errorMessage(error: unknown, fallback: string) { return error instanceof ApiError || error instanceof Error ? error.message || fallback : fallback; }
function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}
const styles = StyleSheet.create({ screen: { gap: 12, paddingVertical: 8 }, searchActions: { flexDirection: 'row', alignItems: 'center', gap: 4 }, tableActions: { flexDirection: 'row', justifyContent: 'center', gap: 4 }, cards: { gap: 6 } });
