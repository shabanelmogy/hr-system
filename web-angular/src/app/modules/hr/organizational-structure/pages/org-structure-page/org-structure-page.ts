import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  CollectionCell,
  CollectionColumnPipe,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RowActions,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSort,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { JobDescriptionDecisionDialog } from '../../components/job-description-decision-dialog/job-description-decision-dialog';
import { OrgStructureEditor } from '../../components/org-structure-editor/org-structure-editor';
import { OrgStructureWorkspace } from '../../state/org-structure-workspace';
import {
  initialOrgQuery,
  isOrgResource,
  orgSortKeys,
  type OrgItem,
} from '../../types/org-structure';

@Component({
  selector: 'erp-org-structure-page',
  providers: [OrgStructureWorkspace],
  imports: [
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    JobDescriptionDecisionDialog,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    OrgStructureEditor,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './org-structure-page.html',
  styleUrl: './org-structure-page.scss',
})
export class OrgStructurePage {
  readonly workspace = inject(OrgStructureWorkspace);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly locale = inject(LocalizationRuntime);

  readonly view = signal<'grid' | 'cards'>('grid');
  readonly toolbar = signal(false);
  readonly sort = signal<CollectionSort | null>(null);
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: OrgItem) => row.id;
  readonly label = (row: OrgItem) =>
    this.locale.language().startsWith('ar') ? row.nameAr : row.nameEn;

  readonly views = computed(
    () =>
      [
        { id: 'grid', icon: 'grid', label: this.locale.translate('views.grid') },
        { id: 'cards', icon: 'cards', label: this.locale.translate('views.cards') },
      ] as const,
  );
  readonly statuses = computed(() =>
    ['active', 'archived', 'all'].map((value) => ({ value, label: this.text('status.' + value) })),
  );

  readonly columns = computed<readonly CollectionColumn<OrgItem>[]>(() => {
    const res = this.workspace.resource();
    const isAr = this.locale.language().startsWith('ar');
    const base: CollectionColumn<OrgItem>[] = [
      {
        key: 'code',
        header: this.text('fields.code'),
        value: (row) => row.code,
        sortField: 'code',
        width: 120,
      },
      {
        key: 'nameAr',
        header: this.text('fields.nameAr'),
        value: (row) => row.nameAr,
        sortField: 'nameAr',
        minWidth: 150,
        flex: 1,
      },
      {
        key: 'nameEn',
        header: this.text('fields.nameEn'),
        value: (row) => row.nameEn,
        sortField: 'nameEn',
        minWidth: 150,
        flex: 1,
      },
    ];
    if (res === 'departments') {
      base.push({
        key: 'branch',
        header: this.text('fields.branch'),
        value: (row) =>
          row.isCentralized
            ? this.text('fields.centralized')
            : ((isAr ? row.branchNameAr : row.branchNameEn) ?? '—'),
        width: 170,
      });
    }
    if (res === 'divisions') {
      base.push({
        key: 'department',
        header: this.text('fields.department'),
        value: (row) => (isAr ? row.departmentNameAr : row.departmentNameEn) ?? '—',
        width: 160,
      });
    }
    if (res === 'job-levels') {
      base.push({
        key: 'levelOrder',
        header: this.text('fields.levelOrder'),
        value: (row) => (row.levelOrder != null ? String(row.levelOrder) : '—'),
        width: 110,
      });
    }
    if (res === 'job-titles') {
      base.push({
        key: 'jobLevel',
        header: this.text('fields.jobLevel'),
        value: (row) => (isAr ? row.jobLevelNameAr : row.jobLevelNameEn) ?? '—',
        width: 160,
      });
    }
    if (res === 'positions') {
      base.push(
        {
          key: 'division',
          header: this.text('fields.division'),
          value: (row) => (isAr ? row.divisionNameAr : row.divisionNameEn) ?? '—',
          width: 150,
        },
        {
          key: 'targetHeadcount',
          header: this.text('fields.targetHeadcount'),
          value: (row) => (row.targetHeadcount != null ? String(row.targetHeadcount) : '—'),
          width: 120,
        },
      );
    }
    if (res === 'job-descriptions') {
      base.push(
        {
          key: 'version',
          header: this.text('fields.version'),
          value: (row) => row.version ?? '—',
          width: 100,
        },
        {
          key: 'approvalStatus',
          header: this.text('fields.approvalStatus'),
          value: (row) => this.approvalLabel(row),
          width: 120,
        },
      );
    }
    base.push({
      key: 'status',
      header: this.text('fields.status'),
      value: (row) => this.status(row),
      width: 110,
    });
    return base;
  });

  readonly actions = (row: OrgItem): readonly GridRowAction[] => {
    const items: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.allowed('edit', row)) {
      items.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.workspace.allowed('approve', row)) {
      items.push({
        id: 'approve',
        label: this.text('decision.approve'),
        icon: 'check',
        tone: 'success',
      });
    }
    if (this.workspace.allowed('reject', row)) {
      items.push({
        id: 'reject',
        label: this.text('decision.reject'),
        icon: 'close',
        tone: 'danger',
      });
    }
    const lifecycle = row.isDeleted ? 'restore' : 'archive';
    if (this.workspace.allowed(lifecycle, row)) {
      items.push({
        id: lifecycle,
        label: this.locale.translate('actions.' + lifecycle),
        icon: lifecycle,
        tone: row.isDeleted ? 'success' : 'danger',
      });
    }
    return items;
  };

  constructor() {
    const routeResource = this.route.snapshot.data['resource'] as string | undefined;
    if (isOrgResource(routeResource)) {
      this.workspace.resource.set(routeResource);
    }
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-org-structure'),
    ]);
  }

  back(): void {
    void this.router.navigateByUrl('/basic-data/organizational-structure');
  }

  choose(view: string): void {
    if (view === 'grid' || view === 'cards') this.view.set(view);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.workspace.patch({ search: change.value.slice(0, 200), pageNumber: 1 });
    }
  }

  changeStatus(status: string): void {
    if (status === 'active' || status === 'archived' || status === 'all') {
      this.workspace.patch({ status, pageNumber: 1 });
    }
  }

  changeSort(sort: CollectionSort | null): void {
    const key = orgSortKeys.find((value) => value === sort?.field);
    if (sort && !key) return;
    this.sort.set(sort);
    this.workspace.patch({
      sortBy: key ?? initialOrgQuery.sortBy,
      sortDirection: sort?.direction ?? initialOrgQuery.sortDirection,
      pageNumber: 1,
    });
  }

  act(row: OrgItem, action: string): void {
    if (
      action === 'view' ||
      action === 'edit' ||
      action === 'archive' ||
      action === 'restore' ||
      action === 'approve' ||
      action === 'reject'
    ) {
      this.workspace.open(action, row.id);
    }
  }

  status(row: OrgItem): string {
    return this.text(row.isDeleted ? 'status.archived' : 'status.active');
  }

  approvalLabel(row: OrgItem): string {
    const raw = row.jobDescriptionStatus;
    if (raw === 1 || raw === 'Approved' || raw === 'approved') return this.text('status.approved');
    if (raw === 2 || raw === 'Rejected' || raw === 'rejected') return this.text('status.rejected');
    if (raw === 3 || raw === 'Expired' || raw === 'expired') return this.text('status.expired');
    return this.text('status.draft');
  }

  text(key: string): string {
    return this.locale.translate('organizationalStructure.' + key, 'hr-org-structure');
  }
}
