import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ApiError } from '@/src/core/api';
import { useAppTheme } from '@/src/core/theme';
import { permissions, useAuthorization } from '@/src/platform/auth';
import { RecordHistoryModal } from '@/src/platform/tools/audit-trail';
import {
  AppDataTable,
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
import { useAppReadOnly } from '@/src/shared/contexts/AppReadOnlyContext';
import { toApiPageNumber, useServerListState } from '@/src/shared/listing';

import type {
  CostCenter,
  CostCenterRequest,
  CostCenterSearchField,
  CostCenterSearchOperator,
  CostCenterSortColumn,
  CostCenterStatus,
} from '../../domain/models/cost-center';
import { CostCenterCard } from '../components/CostCenterCard';
import { CostCenterFilterButton } from '../components/CostCenterFilterButton';
import { CostCenterForm } from '../components/CostCenterForm';
import { CostCenterTreeView } from '../components/CostCenterTreeView';
import {
  useArchiveCostCenter,
  useCostCentersPage,
  useRestoreCostCenter,
  useSaveCostCenter,
} from '../queries/use-cost-centers';

type FormMode = 'create' | 'edit' | 'view';

export function CostCentersScreen() {
  const { t, i18n } = useTranslation();
  const { theme } = useAppTheme();
  const { isReadOnly, notifyBlockedAction } = useAppReadOnly();
  const isAr = i18n.language?.startsWith('ar');

  const { allowed: viewAllowed } = useAuthorization({ requiredPermissions: [permissions.ViewCostCenters] });
  const { allowed: createAllowed } = useAuthorization({ requiredPermissions: [permissions.CreateCostCenters] });
  const { allowed: editAllowed } = useAuthorization({ requiredPermissions: [permissions.EditCostCenters] });
  const { allowed: archiveAllowed } = useAuthorization({ requiredPermissions: [permissions.ArchiveCostCenters] });
  const { allowed: restoreAllowed } = useAuthorization({ requiredPermissions: [permissions.RestoreCostCenters] });
  const { allowed: historyAllowed } = useAuthorization({ requiredPermissions: [permissions.ViewAuditTrail] });

  const canCreate = createAllowed && !isReadOnly;
  const canEdit = editAllowed && !isReadOnly;
  const canArchive = archiveAllowed && !isReadOnly;
  const canRestore = restoreAllowed && !isReadOnly;

  const [status, setStatus] = useState<CostCenterStatus>('active');
  const [searchField, setSearchField] = useState<CostCenterSearchField>('all');
  const [searchOperator, setSearchOperator] = useState<CostCenterSearchOperator>('contains');

  const list = useServerListState<CostCenterSortColumn, { status: CostCenterStatus }>({
    initialFilters: { status: 'active' },
    initialPageSize: 5,
    initialSort: { columnId: 'nameEn', direction: 'ascending' },
  });

  const query = useCostCentersPage({
    pageNumber: toApiPageNumber(list.state.page),
    pageSize: list.state.pageSize,
    search: list.state.search,
    searchField,
    searchOperator,
    status,
    sortBy: list.state.sort?.columnId ?? 'nameEn',
    sortDirection: list.state.sort?.direction === 'descending' ? 'desc' : 'asc',
  });

  const treeQuery = useCostCentersPage({
    pageNumber: 1,
    pageSize: 100,
    search: '',
    searchField: 'all',
    searchOperator: 'contains',
    status,
    sortBy: 'code',
    sortDirection: 'asc',
  });

  const saveMutation = useSaveCostCenter();
  const archiveMutation = useArchiveCostCenter();
  const restoreMutation = useRestoreCostCenter();

  const [mode, setMode] = useState<FormMode>('view');
  const [selected, setSelected] = useState<CostCenter | null>(null);
  const [initialParentId, setInitialParentId] = useState<number | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<CostCenter | null>(null);
  const [logItem, setLogItem] = useState<CostCenter | null>(null);

  const rows = query.data?.items ?? [];

  const open = useCallback(
    (nextMode: FormMode, item: CostCenter | null, parentId?: number) => {
      if (nextMode !== 'view' && isReadOnly) return notifyBlockedAction();
      setMode(nextMode);
      setSelected(item);
      setInitialParentId(parentId);
      setFormOpen(true);
    },
    [isReadOnly, notifyBlockedAction],
  );

  const close = useCallback(() => {
    setFormOpen(false);
    setSelected(null);
    setInitialParentId(undefined);
    setMode('view');
  }, []);

  const save = useCallback(
    async (request: CostCenterRequest) => {
      try {
        await saveMutation.mutateAsync({
          id: mode === 'edit' ? (selected?.id ?? null) : null,
          request,
        });
        close();
        showToast.success(t('organizationalStructure.saved'));
      } catch (error) {
        showToast.error(error, t('organizationalStructure.saveFailed'));
      }
    },
    [close, mode, saveMutation, selected, t],
  );

  const reparent = useCallback(
    async (item: CostCenter, newParentId: number | null) => {
      if (isReadOnly) return notifyBlockedAction();
      try {
        await saveMutation.mutateAsync({
          id: item.id,
          request: {
            code: item.code,
            nameEn: item.nameEn,
            nameAr: item.nameAr,
            descriptionEn: item.descriptionEn,
            descriptionAr: item.descriptionAr,
            parentCostCenterId: newParentId ?? undefined,
            managerId: item.managerId,
          },
        });
        showToast.success(t('organizationalStructure.saved'));
      } catch (error) {
        showToast.error(error, t('organizationalStructure.saveFailed'));
      }
    },
    [isReadOnly, notifyBlockedAction, saveMutation, t],
  );

  const restore = useCallback(
    async (item: CostCenter) => {
      try {
        await restoreMutation.mutateAsync(item.id);
        showToast.success(t('organizationalStructure.restored'));
      } catch (error) {
        showToast.error(error, t('organizationalStructure.restoreFailed'));
      }
    },
    [restoreMutation, t],
  );

  const archive = useCallback(async () => {
    if (!pendingArchive) return;
    try {
      await archiveMutation.mutateAsync(pendingArchive.id);
      setPendingArchive(null);
      showToast.success(t('organizationalStructure.archived'));
    } catch (error) {
      showToast.error(error, t('organizationalStructure.archiveFailed'));
    }
  }, [archiveMutation, pendingArchive, t]);

  const columns = useMemo<AppDataTableColumn<CostCenter>[]>(
    () => [
      {
        id: 'code',
        header: t('organizationalStructure.fields.code'),
        width: 110,
        sortable: true,
        render: (item) => <AppText variant="bodySmall">{item.code}</AppText>,
      },
      {
        id: 'nameEn',
        header: t('organizationalStructure.fields.nameEn'),
        width: 160,
        sortable: true,
        render: (item) => <AppText variant="bodySmall" weight="700">{item.nameEn}</AppText>,
      },
      {
        id: 'nameAr',
        header: t('organizationalStructure.fields.nameAr'),
        width: 160,
        sortable: true,
        render: (item) => <AppText variant="bodySmall">{item.nameAr}</AppText>,
      },
      {
        id: 'parent',
        header: t('organizationalStructure.fields.parentCostCenter'),
        width: 160,
        sortable: true,
        render: (item) => (
          <AppText variant="bodySmall">
            {(isAr ? item.parentNameAr : item.parentNameEn) ?? t('organizationalStructure.currentCompany')}
          </AppText>
        ),
      },
      {
        id: 'status',
        header: t('organizationalStructure.fields.status'),
        width: 150,
        align: 'center',
        render: (item) => (
          <AppStatusBadge
            color={item.isDeleted ? theme.colors.warning : theme.colors.success}
            label={t(item.isDeleted ? 'organizationalStructure.status.archived' : 'organizationalStructure.status.active')}
          />
        ),
      },
      {
        id: 'actions',
        header: t('organizationalStructure.actions'),
        width: 240,
        align: 'center',
        render: (item) => (
          <View style={styles.actions}>
            <AppIconButton icon="eye-outline" label={t('organizationalStructure.view')} onPress={() => open('view', item)} />
            {historyAllowed ? (
              <AppIconButton icon="time-outline" label={t('actions.changeLog')} onPress={() => setLogItem(item)} />
            ) : null}
            {canEdit && !item.isDeleted ? (
              <AppIconButton icon="create-outline" label={t('organizationalStructure.edit')} onPress={() => open('edit', item)} />
            ) : null}
            {item.isDeleted
              ? canRestore
                ? <AppIconButton icon="refresh-outline" label={t('organizationalStructure.restore')} onPress={() => void restore(item)} />
                : null
              : canArchive
                ? <AppIconButton icon="archive-outline" label={t('organizationalStructure.archive')} onPress={() => setPendingArchive(item)} />
                : null}
          </View>
        ),
      },
    ],
    [canArchive, canEdit, canRestore, historyAllowed, isAr, open, restore, t, theme.colors.success, theme.colors.warning],
  );

  if (!viewAllowed) return <AppScreen><AppStateView message={t('organizationalStructure.permissionDenied')} state="error" /></AppScreen>;
  if (query.isLoading) return <AppScreen><AppStateView state="loading" /></AppScreen>;
  if (query.error) {
    return (
      <AppScreen>
        <AppStateView
          message={errorMessage(query.error, t('organizationalStructure.loadFailed'))}
          onRetry={() => void query.refetch()}
          state="error"
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      contentContainerStyle={styles.screen}
      edges={['left', 'right', 'bottom']}
      refreshControl={
        <RefreshControl
          colors={[theme.colors.primary]}
          onRefresh={() => void query.refetch()}
          refreshing={query.isRefetching}
          tintColor={theme.colors.primary}
        />
      }
    >
      <AppListScreen<CostCenter, 'table' | 'cards' | 'tree'>
        defaultView="tree"
        emptyContent={<AppStateView message={t('organizationalStructure.empty')} state="empty" />}
        fillViewSelector
        filterControl={
          <CostCenterFilterButton
            field={searchField}
            onApply={(values) => {
              setSearchField(values.field);
              setSearchOperator(values.operator);
              setStatus(values.status);
              list.setPage(0);
            }}
            operator={searchOperator}
            status={status}
          />
        }
        isFetching={query.isFetching}
        items={rows}
        onSearchChange={(value) => list.setSearchInput(value)}
        searchActions={
          canCreate ? (
            <AppIconButton
              color={theme.colors.onPrimary}
              icon="add-outline"
              label={t('organizationalStructure.add')}
              onPress={() => open('create', null)}
              size={22}
              style={({ pressed }) => ({
                backgroundColor: theme.colors.primary,
                opacity: pressed ? 0.75 : 1,
              })}
            />
          ) : null
        }
        searchPlaceholder={t('organizationalStructure.resources.cost-centers')}
        searchValue={list.searchInput}
        serverPagination={{
          onPageChange: list.setPage,
          onPageSizeChange: list.setPageSize,
          page: list.state.page,
          pageSize: list.state.pageSize,
          pageSizeOptions: [3, 5, 10],
          totalItems: query.data?.metaData.totalCount ?? 0,
        }}
        showResultCount={false}
        showViewLabels
        views={[
          {
            value: 'table',
            icon: 'grid-outline',
            label: t('multiView.table'),
            defaultPageSize: 5,
            render: (items) => (
              <AppDataTable
                columns={columns}
                getRowKey={(item) => item.id}
                onRowDoublePress={(item) => open('view', item)}
                rows={items}
                serverState={{
                  onPageChange: list.setPage,
                  onPageSizeChange: list.setPageSize,
                  onSortChange: (sort) => list.setSort(sort ? { columnId: sort.columnId as CostCenterSortColumn, direction: sort.direction } : null),
                  page: list.state.page,
                  pageSize: list.state.pageSize,
                  sort: list.state.sort,
                  totalRows: query.data?.metaData.totalCount ?? 0,
                }}
                showPagination={false}
              />
            ),
          },
          {
            value: 'cards',
            icon: 'albums-outline',
            label: t('multiView.cards'),
            defaultPageSize: 3,
            scrollable: true,
            render: (items) => (
              <View style={styles.cards}>
                {items.map((item, index) => (
                  <CostCenterCard
                    active={index === 0}
                    canArchive={canArchive}
                    canEdit={canEdit}
                    canRestore={canRestore}
                    item={item}
                    key={item.id}
                    onArchive={setPendingArchive}
                    onEdit={(value) => open('edit', value)}
                    onRestore={(value) => void restore(value)}
                    onView={(value) => open('view', value)}
                    onViewLogs={historyAllowed ? setLogItem : undefined}
                  />
                ))}
              </View>
            ),
          },
          {
            value: 'tree',
            icon: 'git-network-outline',
            label: t('multiView.tree'),
            paginate: false,
            renderWhenEmpty: true,
            scrollable: true,
            render: (items) => (
              <CostCenterTreeView
                canCreate={canCreate}
                canDelete={canArchive || canRestore}
                canEdit={canEdit}
                items={treeQuery.data?.items ?? items}
                onAddChild={(item) => open('create', null, item.id)}
                onDelete={(item) => (item.isDeleted ? void restore(item) : setPendingArchive(item))}
                onEdit={(item) => open('edit', item)}
                onReparent={reparent}
                onView={(item) => open('view', item)}
              />
            ),
          },
        ]}
      />
      {formOpen ? (
        <CostCenterForm
          initialParentCostCenterId={initialParentId}
          item={selected}
          loading={saveMutation.isPending}
          mode={mode}
          onClose={close}
          onSave={save}
        />
      ) : null}
      <ConfirmationDialog
        confirmLabel={t('organizationalStructure.archive')}
        description={t('organizationalStructure.archiveDescription', { name: pendingArchive?.nameEn ?? '' })}
        loading={archiveMutation.isPending}
        onCancel={() => setPendingArchive(null)}
        onConfirm={() => void archive()}
        title={t('organizationalStructure.archiveTitle')}
        tone="warning"
        visible={pendingArchive !== null}
      />
      {logItem ? (
        <RecordHistoryModal
          entityKey={logItem.id}
          entityName="CostCenter"
          moduleCode="acc"
          onClose={() => setLogItem(null)}
          subtitle={[logItem.code ? `[${logItem.code}]` : null, isAr ? logItem.nameAr : logItem.nameEn].filter(Boolean).join(' ')}
          visible
        />
      ) : null}
    </AppScreen>
  );
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message || fallback : fallback;
}

const styles = StyleSheet.create({
  screen: { gap: 12, paddingVertical: 8 },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  cards: { gap: 7 },
});
