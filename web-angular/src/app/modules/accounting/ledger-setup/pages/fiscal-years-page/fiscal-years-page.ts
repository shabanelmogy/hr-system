import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import {
  CommandFailure,
  createScopedRead,
  createViewPreference,
} from '../../../../../shared/data/public-api';
import {
  ActionButton,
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
  SortDirectionButton,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearch,
  type CollectionSearchChange,
  type CollectionSort,
  type CollectionSource,
  type GridRowAction,
  type PageViewOption,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { ModuleCatalogState } from '../../../../../platform/modules/public-api';
import { TenantReportView } from '../../../../reporting/tenant-reports/public-api';
import { tenantReportAllowed } from '../../../../reporting/tenant-reports/policy.public-api';
import { FiscalContextState } from '../../../fiscal-year-context/public-api';
import { accountingGrants, fiscalYearsAllowed, hasAccountingGrant } from '../../policy.public-api';
import { FiscalYearEditor } from '../../components/fiscal-year-editor/fiscal-year-editor';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import {
  fiscalYearStatusKey,
  type FiscalYearDetail,
  type FiscalYearLifecycleAction,
  type FiscalYearListItem,
  type FiscalYearMutation,
} from '../../types/ledger-setup';

type FiscalYearView = 'grid' | 'cards' | 'report';
type ConfirmMode = 'archive' | 'restore' | FiscalYearLifecycleAction | null;
type SortField = 'code' | 'nameAr' | 'nameEn' | 'startDate' | 'endDate' | 'status' | 'createdOn';
type SearchField = 'all' | 'code' | 'nameAr' | 'nameEn';
type SearchOperator =
  'contains' | 'doesNotContain' | 'equals' | 'doesNotEqual' | 'startsWith' | 'endsWith';

const searchFields: readonly SearchField[] = ['all', 'code', 'nameAr', 'nameEn'];
const searchOperators: readonly SearchOperator[] = [
  'contains',
  'doesNotContain',
  'equals',
  'doesNotEqual',
  'startsWith',
  'endsWith',
];
const sortFields: readonly SortField[] = [
  'startDate',
  'endDate',
  'code',
  'nameAr',
  'nameEn',
  'status',
  'createdOn',
];
const validSortFields: ReadonlySet<string> = new Set<SortField>(sortFields);
const validSearchFields: ReadonlySet<string> = new Set<SearchField>(searchFields);
const validSearchOperators: ReadonlySet<string> = new Set<SearchOperator>(searchOperators);

@Component({
  selector: 'erp-fiscal-years-page',
  imports: [
    ActionButton,
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    FiscalYearEditor,
    TenantReportView,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    PageHeader,
    RowActions,
    SortDirectionButton,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './fiscal-years-page.html',
  styleUrl: './fiscal-years-page.scss',
})
export class FiscalYearsPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly fiscalContext = inject(FiscalContextState, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private detailRevision = 0;
  private readonly actor = computed(() => this.auth.readIdentity());
  private readonly modules = inject(ModuleCatalogState);
  private readonly reportView = viewChild(TenantReportView);

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly toolbar = signal(false);
  readonly reportFiltersVisible = signal(true);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(10);
  readonly searchValue = signal('');
  readonly searchField = signal<SearchField>('all');
  readonly searchOperator = signal<SearchOperator>('contains');
  readonly recordStatus = signal('active');
  readonly lifecycleFilter = signal('all');
  readonly sortBy = signal<SortField>('startDate');
  readonly sortDirection = signal<'asc' | 'desc'>('desc');

  readonly editorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly confirmMode = signal<ConfirmMode>(null);
  readonly selected = signal<FiscalYearListItem | null>(null);
  readonly detail = signal<FiscalYearDetail | null>(null);
  readonly loadingDetail = signal(false);
  readonly detailError = signal('');
  readonly pending = signal(false);
  readonly error = signal('');

  readonly isReadOnly = computed(() => Boolean(this.actor()?.tenantReadOnly));
  readonly canReport = computed(() => {
    const catalog = this.modules.state();
    return (
      fiscalYearsAllowed(this.actor()) &&
      tenantReportAllowed(this.actor()) &&
      catalog.kind === 'ready' &&
      catalog.modules.some(({ code }) => code === 'reporting')
    );
  });
  readonly reportFilters = computed(() => [
    { key: 'Code', label: this.text('fields.code') },
    { key: 'NameAr', label: this.locale.translate('general.nameAr') },
    { key: 'NameEn', label: this.locale.translate('general.nameEn') },
  ]);
  readonly reportHeaderActions = computed(() =>
    this.view() === 'report' ? (this.reportView()?.headerActions() ?? null) : null,
  );

  private readonly preference = createViewPreference<FiscalYearView>({
    storageKey: 'erp-angular:views:fiscal-years-view-layout',
    defaultValue: 'grid',
    allowedValues: () => this.views().map((option) => option.id),
    canSynchronize: () =>
      fiscalYearsAllowed(this.actor()) &&
      this.editorMode() === null &&
      this.confirmMode() === null &&
      !this.pending(),
  });
  readonly view = this.preference.value;
  readonly filtersVisible = computed(() =>
    this.view() === 'report' ? this.reportFiltersVisible() : this.toolbar(),
  );

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor
        ? {
            actor,
            pageNumber: this.pageNumber(),
            pageSize: this.pageSize(),
            search: this.searchValue(),
            searchField: this.searchField(),
            searchOperator: this.searchOperator(),
            recordStatus: this.recordStatus(),
            lifecycleStatus: this.lifecycleFilter(),
            sortBy: this.sortBy(),
            sortDirection: this.sortDirection(),
          }
        : null;
    }),
    ({ actor }) => fiscalYearsAllowed(actor),
    (q) =>
      this.service.fiscalYears({
        pageNumber: q.pageNumber,
        pageSize: q.pageSize,
        search: q.search,
        searchField: q.searchField,
        searchOperator: q.searchOperator,
        recordStatus: q.recordStatus,
        lifecycleStatus: q.lifecycleStatus,
        sortBy: q.sortBy,
        sortDirection: q.sortDirection,
      }),
  );

  readonly hasActiveFilters = computed(
    () =>
      this.searchValue().trim().length > 0 ||
      this.searchField() !== 'all' ||
      this.searchOperator() !== 'contains' ||
      this.recordStatus() !== 'active' ||
      this.lifecycleFilter() !== 'all',
  );

  readonly currentSort = computed<CollectionSort>(() => ({
    field: this.sortBy(),
    direction: this.sortDirection(),
  }));

  readonly search = computed<CollectionSearch>(() => ({
    value: this.searchValue(),
    placeholder: this.text('search.placeholder'),
    maxLength: 200,
    field: {
      label: this.text('search.column'),
      value: this.searchField(),
      options: searchFields.map((value) => ({
        value,
        label: this.text(`search.fields.${value}`),
      })),
    },
    operator: {
      label: this.text('search.condition'),
      value: this.searchOperator(),
      options: searchOperators.map((value) => ({
        value,
        label: this.text(`search.operators.${value}`),
      })),
    },
  }));

  readonly sortOptions = computed(() =>
    sortFields.map((value) => ({
      value,
      label: this.text(`sort.${value}`),
    })),
  );

  readonly canCreate = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.createFiscalYears),
  );
  readonly canEdit = computed(
    () => !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.editFiscalYears),
  );
  readonly canArchive = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.archiveFiscalYears),
  );
  readonly canRestore = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.restoreFiscalYears),
  );
  readonly canOpen = computed(
    () => !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.openFiscalYears),
  );
  readonly canBeginClosing = computed(
    () =>
      !this.isReadOnly() &&
      hasAccountingGrant(this.actor(), accountingGrants.beginClosingFiscalYears),
  );
  readonly canClose = computed(
    () => !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.closeFiscalYears),
  );
  readonly canLock = computed(
    () => !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.lockFiscalYears),
  );
  readonly canReopen = computed(
    () =>
      !this.isReadOnly() && hasAccountingGrant(this.actor(), accountingGrants.reopenFiscalYears),
  );
  readonly canSetCurrent = computed(
    () =>
      !this.isReadOnly() &&
      hasAccountingGrant(this.actor(), accountingGrants.setCurrentFiscalYears),
  );

  readonly views = computed<readonly PageViewOption<FiscalYearView>[]>(() => [
    { id: 'grid', icon: 'grid', label: this.locale.translate('views.grid') },
    { id: 'cards', icon: 'cards', label: this.locale.translate('views.cards') },
    ...(this.canReport()
      ? [
          {
            id: 'report' as const,
            icon: 'report' as const,
            label: this.locale.translate('views.report'),
          },
        ]
      : []),
  ]);
  readonly recordOptions = computed(() => [
    { value: 'active', label: this.text('recordStatus.active') },
    { value: 'archived', label: this.text('recordStatus.archived') },
    { value: 'all', label: this.text('recordStatus.all') },
  ]);
  readonly lifecycleOptions = computed(() => [
    { value: 'all', label: this.text('status.all') },
    { value: 'draft', label: this.text('status.draft') },
    { value: 'open', label: this.text('status.open') },
    { value: 'closing', label: this.text('status.closing') },
    { value: 'closed', label: this.text('status.closed') },
    { value: 'locked', label: this.text('status.locked') },
  ]);

  readonly source = computed<CollectionSource<FiscalYearListItem>>(() => {
    const query = {
      scopeKey: `fiscal-years:${this.actor()?.companyId ?? ''}`,
      criteriaKey: JSON.stringify({
        s: this.searchValue(),
        sf: this.searchField(),
        so: this.searchOperator(),
        r: this.recordStatus(),
        l: this.lifecycleFilter(),
        sb: this.sortBy(),
        sd: this.sortDirection(),
      }),
      pageIndex: this.pageNumber() - 1,
      pageSize: this.pageSize(),
    };
    const state = this.read.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: state.data.items,
            total: state.data.metaData.totalCount,
            hasNextPage: state.data.metaData.currentPage < state.data.metaData.totalPages,
          },
        }
      : { query, kind: state.kind };
  });

  readonly columns = computed<readonly CollectionColumn<FiscalYearListItem>[]>(() => {
    const isAr = this.locale.language().startsWith('ar');
    return [
      { key: 'code', header: this.text('fields.code'), sortField: 'code', value: (r) => r.code },
      {
        key: 'name',
        header: this.locale.translate(isAr ? 'general.nameAr' : 'general.nameEn'),
        sortField: isAr ? 'nameAr' : 'nameEn',
        value: (r) => (isAr ? r.nameAr : r.nameEn),
      },
      {
        key: 'startDate',
        header: this.text('fields.startDate'),
        sortField: 'startDate',
        value: (r) => r.startDate,
      },
      {
        key: 'endDate',
        header: this.text('fields.endDate'),
        sortField: 'endDate',
        value: (r) => r.endDate,
      },
      {
        key: 'periods',
        header: this.text('fields.periods'),
        value: (r) => String(r.periodsCount),
      },
      {
        key: 'status',
        header: this.text('fields.status'),
        sortField: 'status',
        value: (r) => this.text('status.' + fiscalYearStatusKey(r.status)),
      },
      {
        key: 'current',
        header: this.text('fields.current'),
        value: (r) => (r.isCurrent ? this.text('fields.current') : '—'),
      },
    ];
  });

  readonly id = (row: FiscalYearListItem) => String(row.id);
  readonly label = (row: FiscalYearListItem) => row.code;

  readonly actions = (row: FiscalYearListItem): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (row.isDeleted) {
      if (this.canRestore()) {
        list.push({
          id: 'restore',
          label: this.locale.translate('actions.restore'),
          icon: 'restore',
          tone: 'success',
        });
      }
      return list;
    }
    if (this.canEdit() && row.status === 1) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.canOpen() && row.status === 1) {
      list.push({
        id: 'open',
        label: this.text('lifecycle.open'),
        icon: 'check',
        tone: 'success',
      });
    }
    if (this.canBeginClosing() && row.status === 2) {
      list.push({
        id: 'begin-closing',
        label: this.text('lifecycle.beginClosing'),
        icon: 'assessment',
      });
    }
    if (this.canClose() && row.status === 3) {
      list.push({
        id: 'close',
        label: this.text('lifecycle.close'),
        icon: 'archive',
        tone: 'warning',
      });
    }
    if (this.canLock() && row.status === 4) {
      list.push({ id: 'lock', label: this.text('lifecycle.lock'), icon: 'lock', tone: 'warning' });
    }
    if (this.canReopen() && (row.status === 4 || row.status === 5)) {
      list.push({ id: 'reopen', label: this.text('lifecycle.reopen'), icon: 'restore' });
    }
    if (this.canSetCurrent() && !row.isCurrent && row.status === 2) {
      list.push({
        id: 'set-current',
        label: this.text('actions.setCurrent'),
        icon: 'check',
        tone: 'success',
      });
    }
    if (this.canArchive() && row.status === 1 && !row.isCurrent) {
      list.push({
        id: 'archive',
        label: this.locale.translate('actions.archive'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    return list;
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    this.fiscalContext?.changes.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.read.pending()) this.read.invalidate();
      else this.read.refreshInBackground();
      // Keep the original row version for drafts and confirmations.
      if (this.editorMode() === 'view') this.retryDetail();
    });
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
  }

  text(key: string): string {
    return this.locale.translate('fiscalYears.' + key, 'accounting');
  }

  localizedName(row: FiscalYearListItem): string {
    return this.locale.language().startsWith('ar') ? row.nameAr : row.nameEn;
  }

  periodsCountLabel(count: number): string {
    return this.locale.translate('fiscalYears.periods.count', 'accounting', { count });
  }

  statusKey(status: FiscalYearListItem['status']): string {
    return fiscalYearStatusKey(status);
  }

  statusAccent(status: number): string {
    if (status === 2) return 'var(--success)';
    if (status === 3) return 'var(--warning)';
    if (status === 4) return 'var(--destructive)';
    if (status === 5) return 'var(--muted-foreground)';
    return 'var(--primary)';
  }

  chooseView(next: string): void {
    if (next === 'report' && !this.canReport()) return;
    if (next === 'grid' || next === 'cards' || next === 'report') {
      this.preference.choose(next);
    }
  }

  toggleFilters(): void {
    const visible = this.view() === 'report' ? this.reportFiltersVisible : this.toolbar;
    visible.update((open) => !open);
  }

  refreshCurrent(): void {
    if (this.view() === 'report') {
      this.reportView()?.catalog.refresh();
    } else {
      this.read.refresh();
    }
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.searchValue.set(change.value.trim());
    } else if ('field' in change && validSearchFields.has(change.field)) {
      this.searchField.set(change.field as SearchField);
    } else if ('operator' in change && validSearchOperators.has(change.operator)) {
      this.searchOperator.set(change.operator as SearchOperator);
    }
    this.pageNumber.set(1);
  }

  changeSort(sort: CollectionSort | null): void {
    if (sort && validSortFields.has(sort.field)) {
      this.sortBy.set(sort.field as SortField);
      this.sortDirection.set(sort.direction);
    } else {
      this.sortBy.set('startDate');
      this.sortDirection.set('desc');
    }
    this.pageNumber.set(1);
  }

  chooseSortField(field: string): void {
    if (validSortFields.has(field)) {
      this.sortBy.set(field as SortField);
      this.pageNumber.set(1);
    }
  }

  chooseSortDirection(direction: 'asc' | 'desc' | null): void {
    // The shared button emits null after descending. Fiscal years always have a sort.
    this.sortDirection.set(direction ?? 'asc');
    this.pageNumber.set(1);
  }

  resetFilters(): void {
    this.searchValue.set('');
    this.searchField.set('all');
    this.searchOperator.set('contains');
    this.recordStatus.set('active');
    this.lifecycleFilter.set('all');
    this.pageNumber.set(1);
  }

  openAdd(): void {
    this.selected.set(null);
    this.detail.set(null);
    this.loadingDetail.set(false);
    this.detailError.set('');
    this.error.set('');
    this.editorMode.set('add');
  }

  async act(row: FiscalYearListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    this.detailError.set('');
    if (action === 'view' || action === 'edit') {
      this.editorMode.set(action);
      this.detail.set(null);
      await this.loadDetail(row.id);
      return;
    }
    if (
      action === 'archive' ||
      action === 'restore' ||
      action === 'open' ||
      action === 'begin-closing' ||
      action === 'close' ||
      action === 'lock' ||
      action === 'reopen' ||
      action === 'set-current'
    ) {
      this.confirmMode.set(action);
    }
  }

  retryDetail(): void {
    const row = this.selected();
    if (row) {
      void this.loadDetail(row.id);
    }
  }

  private async loadDetail(id: number): Promise<void> {
    const revision = ++this.detailRevision;
    const actor = this.actor();
    const current = () =>
      revision === this.detailRevision &&
      this.actor() === actor &&
      this.selected()?.id === id &&
      !this.lifetime.signal.aborted;
    this.loadingDetail.set(true);
    this.detailError.set('');
    try {
      const res = await firstValueFrom(
        this.service.fiscalYearDetail(id).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (current()) this.detail.set(res);
    } catch {
      if (current()) {
        this.detail.set(null);
        this.detailError.set(this.text('messages.fetchError'));
      }
    } finally {
      if (current()) this.loadingDetail.set(false);
    }
  }

  closeEditor(): void {
    this.detailRevision++;
    this.editorMode.set(null);
    this.selected.set(null);
    this.detail.set(null);
    this.loadingDetail.set(false);
    this.detailError.set('');
    this.error.set('');
  }

  async save(body: FiscalYearMutation): Promise<void> {
    const isEdit = this.editorMode() === 'edit';
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.detail();
      if (isEdit && current) {
        await firstValueFrom(
          this.service
            .updateFiscalYear(current.id, { ...body, rowVersion: current.rowVersion })
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('fiscalYears.messages.updated', 'accounting', { code: body.code });
      } else {
        await firstValueFrom(
          this.service
            .createFiscalYear(body)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('fiscalYears.messages.created', 'accounting', { code: body.code });
      }
      this.closeEditor();
      this.read.refresh();
      this.fiscalContext?.refresh();
    } catch (err) {
      this.handleFailure(err, isEdit ? 'messages.updateError' : 'messages.createError');
    } finally {
      this.pending.set(false);
    }
  }

  confirmTitleKey(): string {
    const mode = this.confirmMode();
    if (mode === 'begin-closing') return 'confirm.beginClosingTitle';
    if (mode === 'set-current') return 'confirm.setCurrentTitle';
    return `confirm.${mode ?? 'open'}Title`;
  }

  confirmDescKey(): string {
    const mode = this.confirmMode();
    if (mode === 'begin-closing') return 'confirm.beginClosingDescription';
    if (mode === 'set-current') return 'confirm.setCurrentDescription';
    return `confirm.${mode ?? 'open'}Description`;
  }

  confirmLabelText(): string {
    const mode = this.confirmMode();
    if (mode === 'archive') return this.locale.translate('actions.archive');
    if (mode === 'restore') return this.locale.translate('actions.restore');
    if (mode === 'begin-closing') return this.text('lifecycle.beginClosing');
    if (mode === 'set-current') return this.text('actions.setCurrent');
    return this.text(`lifecycle.${mode ?? 'open'}`);
  }

  async confirm(): Promise<void> {
    const row = this.selected();
    const mode = this.confirmMode();
    if (!row || !mode) return;
    this.pending.set(true);
    try {
      if (mode === 'archive') {
        await firstValueFrom(
          this.service
            .archiveFiscalYear(row.id, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('fiscalYears.messages.archived', 'accounting');
      } else if (mode === 'restore') {
        await firstValueFrom(
          this.service
            .restoreFiscalYear(row.id, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('fiscalYears.messages.restored', 'accounting');
      } else {
        const updated = await firstValueFrom(
          this.service
            .fiscalYearLifecycle(row.id, mode, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        if (mode === 'set-current') {
          this.notices.success('fiscalYears.messages.currentChanged', 'accounting', {
            code: updated.code,
          });
        } else {
          this.notices.success('fiscalYears.messages.lifecycleChanged', 'accounting', {
            code: updated.code,
            status: this.text('status.' + fiscalYearStatusKey(updated.status)),
          });
        }
      }
      this.confirmMode.set(null);
      this.selected.set(null);
      this.read.refresh();
      this.fiscalContext?.refresh();
    } catch (err) {
      const errorKey =
        mode === 'archive'
          ? 'messages.archiveError'
          : mode === 'restore'
            ? 'messages.restoreError'
            : mode === 'set-current'
              ? 'messages.currentError'
              : 'messages.lifecycleError';
      this.handleFailure(err, errorKey);
    } finally {
      this.pending.set(false);
    }
  }

  private handleFailure(err: unknown, key: string): void {
    const status =
      err instanceof CommandFailure
        ? err.status
        : err instanceof HttpErrorResponse
          ? err.status
          : 0;
    if (status === 409) {
      this.notices.failure('fiscalYears.messages.conflictReloaded', 'accounting');
      this.confirmMode.set(null);
      this.closeEditor();
      this.read.refresh();
      return;
    }
    this.error.set(this.text(key));
    this.notices.failure('fiscalYears.' + key, 'accounting');
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}
