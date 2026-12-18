import { Component, computed, inject } from '@angular/core';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  ActionButton,
  AppIcon,
  CollectionCell,
  CollectionColumnPipe,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { TenantCrystalReportCreateDialog } from '../../components/tenant-crystal-report-create-dialog/tenant-crystal-report-create-dialog';
import { TenantCrystalReportDetailDialog } from '../../components/tenant-crystal-report-detail-dialog/tenant-crystal-report-detail-dialog';
import { TenantCrystalReportImportDialog } from '../../components/tenant-crystal-report-import-dialog/tenant-crystal-report-import-dialog';
import { TenantCrystalReportManagerState } from '../../state/tenant-crystal-report-manager-state';
import type {
  TenantCrystalReportListItem,
  TenantCrystalReportStatus,
} from '../../types/tenant-crystal-report';

@Component({
  selector: 'erp-tenant-crystal-report-manager-page',
  providers: [TenantCrystalReportManagerState],
  imports: [
    ActionButton,
    AppIcon,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    StatusBadge,
    TenantCrystalReportCreateDialog,
    TenantCrystalReportDetailDialog,
    TenantCrystalReportImportDialog,
    UiTextPipe,
  ],
  templateUrl: './tenant-crystal-report-manager-page.html',
  styleUrl: './tenant-crystal-report-manager-page.scss',
})
export class TenantCrystalReportManagerPage {
  readonly state = inject(TenantCrystalReportManagerState);
  private readonly locale = inject(LocalizationRuntime);

  readonly rowId = (row: TenantCrystalReportListItem) => row.id;
  readonly rowLabel = (row: TenantCrystalReportListItem) => row.displayName;

  readonly total = computed(() => {
    const source = this.state.source();
    return source.kind === 'ready' ? (source.result?.total ?? null) : null;
  });

  readonly entityOptions = computed(() => [
    { value: '', label: this.locale.translate('globalTemplates.allEntities', 'reporting') },
    ...this.state.entities().map((entity) => ({
      value: entity.entityKey,
      label: this.state.entityLabel(entity.entityKey),
    })),
  ]);

  readonly statusOptions = computed(() => [
    { value: '', label: this.text('allStatuses') },
    { value: 'published', label: this.text('published') },
    { value: 'draft', label: this.text('draft') },
    { value: 'archived', label: this.text('archived') },
  ]);

  readonly columns = computed<readonly CollectionColumn<TenantCrystalReportListItem>[]>(() => [
    {
      key: 'name',
      header: this.text('displayName'),
      value: (row) => row.displayName,
      minWidth: 180,
      flex: 1,
    },
    {
      key: 'entity',
      header: this.text('entity'),
      value: (row) => this.state.entityLabel(row.entityKey),
      minWidth: 150,
    },
    {
      key: 'reportKey',
      header: this.text('reportKey'),
      value: (row) => row.reportKey,
      minWidth: 160,
    },
    {
      key: 'version',
      header: this.text('version'),
      value: (row) => (row.currentVersionNumber === null ? '—' : 'v' + row.currentVersionNumber),
      width: 100,
    },
    {
      key: 'status',
      header: this.text('status'),
      value: (row) =>
        this.text(row.isArchived ? 'archived' : row.isPublished ? 'published' : 'draft'),
      width: 130,
    },
    {
      key: 'updated',
      header: this.text('updatedOn'),
      value: (row) => this.state.formatDateTime(row.updatedOn),
      minWidth: 170,
    },
  ]);

  readonly rowActions = (row: TenantCrystalReportListItem): readonly GridRowAction[] => {
    const can = this.state.capabilities();
    return [
      { id: 'view', icon: 'view', label: this.locale.translate('actions.view') },
      ...(can.download && row.isPublished && !row.isArchived
        ? [{ id: 'download', icon: 'download' as const, label: this.text('download') }]
        : []),
      ...(can.remove && !row.isArchived
        ? [
            {
              id: 'archive',
              icon: 'archive' as const,
              tone: 'danger' as const,
              label: this.text('archive'),
            },
          ]
        : []),
    ];
  };

  readonly archiveConfirmDescription = computed(() =>
    this.locale.translate('crystalReports.archiveConfirm', 'reporting', {
      name: this.state.archiveTarget()?.displayName ?? '',
    }),
  );

  constructor() {
    void this.locale.loadNamespace('reporting');
  }

  selectEntity(entityKey: string): void {
    this.state.patchCriteria({ entityKey, pageIndex: 0 });
  }

  selectStatus(status: string): void {
    const valid: TenantCrystalReportStatus | '' =
      status === 'published' || status === 'draft' || status === 'archived' ? status : '';
    this.state.patchCriteria({ status: valid, pageIndex: 0 });
  }

  search(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.state.patchCriteria({ search: change.value, pageIndex: 0 });
    }
  }

  act(row: TenantCrystalReportListItem, action: string): void {
    if (action === 'view') this.state.openDetail(row);
    if (action === 'download') void this.state.downloadPublished(row.id, row.reportKey + '.rpt');
    if (action === 'archive') this.state.requestArchive(row);
  }

  private text(key: string): string {
    return this.locale.translate('crystalReports.' + key, 'reporting');
  }
}
