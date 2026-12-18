import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  CardList,
  CollectionCardTemplate,
  CollectionCardFooter,
  CollectionCardHeader,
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
import { BranchEditor } from '../../components/branch-editor/branch-editor';
import { BranchWorkspace } from '../../state/branch-workspace';
import { branchSortKeys, initialBranchQuery, type Branch } from '../../types/branch';

@Component({
  selector: 'erp-branches-page',
  providers: [BranchWorkspace],
  imports: [
    BranchEditor,
    CardList,
    CollectionCardTemplate,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    OptionSelect,
    NgTemplateOutlet,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './branches-page.html',
  styleUrl: './branches-page.scss',
})
export class BranchesPage {
  readonly workspace = inject(BranchWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly toolbar = signal(false);
  readonly sort = signal<CollectionSort | null>(null);
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: Branch) => row.id;
  readonly label = (row: Branch) => (this.locale.language() === 'ar' ? row.nameAr : row.nameEn);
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
  readonly columns = computed<readonly CollectionColumn<Branch>[]>(() => [
    {
      key: 'code',
      header: this.text('fields.code'),
      value: (row) => row.code,
      sortField: 'code',
      width: 110,
    },
    {
      key: 'nameAr',
      header: this.text('fields.nameAr'),
      value: (row) => row.nameAr,
      sortField: 'nameAr',
      minWidth: 155,
      flex: 1,
    },
    {
      key: 'nameEn',
      header: this.text('fields.nameEn'),
      value: (row) => row.nameEn,
      sortField: 'nameEn',
      minWidth: 155,
      flex: 1,
    },
    {
      key: 'headquarters',
      header: this.text('fields.headquarters'),
      value: (row) => this.text(row.isHeadquarters ? 'yes' : 'no'),
      width: 130,
    },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (row) => this.status(row),
      width: 100,
    },
  ]);
  readonly lifecycle = computed(() => {
    const action = this.workspace.entry()?.action;
    return action === 'archive' || action === 'restore' ? action : null;
  });
  readonly actions = (row: Branch): readonly GridRowAction[] => {
    const action = row.isDeleted ? 'restore' : 'archive';
    const actions: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.allowed('edit', row))
      actions.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    if (this.workspace.allowed(action, row))
      actions.push({
        id: action,
        label: this.locale.translate('actions.' + action),
        icon: action,
        tone: row.isDeleted ? 'success' : 'danger',
      });
    return actions;
  };

  constructor() {
    void this.locale.loadNamespace('hr-org-structure');
  }

  choose(view: string): void {
    if (view === 'grid' || view === 'cards') this.view.set(view);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change)
      this.workspace.patch({ search: change.value.slice(0, 200), pageNumber: 1 });
  }

  changeStatus(status: string): void {
    if (status === 'active' || status === 'archived' || status === 'all')
      this.workspace.patch({ status, pageNumber: 1 });
  }

  changeSort(sort: CollectionSort | null): void {
    const key = branchSortKeys.find((value) => value === sort?.field);
    if (sort && !key) return;
    this.sort.set(sort);
    this.workspace.patch({
      sortBy: key ?? initialBranchQuery.sortBy,
      sortDirection: sort?.direction ?? initialBranchQuery.sortDirection,
      pageNumber: 1,
    });
  }

  act(row: Branch, action: string): void {
    if (action === 'view' || action === 'edit' || action === 'archive' || action === 'restore')
      this.workspace.open(action, row.id);
  }

  status(row: Branch): string {
    return row.isDeleted
      ? this.text('status.archived')
      : row.isOperationallyActive
        ? this.text('status.active')
        : this.locale.translate('common.inactive');
  }

  text(key: string): string {
    return this.locale.translate('organizationalStructure.' + key, 'hr-org-structure');
  }
}
