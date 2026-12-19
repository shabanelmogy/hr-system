import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  CollectionCell,
  CollectionColumnPipe,
  ConfirmationDialog,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RowActions,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { accountingGrants, fiscalYearsAllowed, hasAccountingGrant } from '../../policy.public-api';
import { LedgerSetupNav } from '../../components/ledger-setup-nav/ledger-setup-nav';
import { FiscalYearEditor } from '../../components/fiscal-year-editor/fiscal-year-editor';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import {
  fiscalYearStatusKey,
  type FiscalYearDetail,
  type FiscalYearLifecycleAction,
  type FiscalYearListItem,
  type FiscalYearMutation,
} from '../../types/ledger-setup';

type ConfirmMode = 'archive' | 'restore' | FiscalYearLifecycleAction | null;

@Component({
  selector: 'erp-fiscal-years-page',
  imports: [
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FiscalYearEditor,
    LedgerSetupNav,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './fiscal-years-page.html',
  styleUrl: './fiscal-years-page.scss',
})
export class FiscalYearsPage {
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly pageNumber = signal(1);
  readonly pageSize = signal(10);
  readonly searchValue = signal('');
  readonly recordStatus = signal('active');
  readonly lifecycleFilter = signal('all');

  readonly editorMode = signal<'add' | 'edit' | 'view' | null>(null);
  readonly confirmMode = signal<ConfirmMode>(null);
  readonly selected = signal<FiscalYearListItem | null>(null);
  readonly detail = signal<FiscalYearDetail | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor
        ? {
            actor,
            pageNumber: this.pageNumber(),
            pageSize: this.pageSize(),
            search: this.searchValue(),
            recordStatus: this.recordStatus(),
            lifecycleStatus: this.lifecycleFilter(),
          }
        : null;
    }),
    ({ actor }) => fiscalYearsAllowed(actor),
    (q) =>
      this.service.fiscalYears({
        pageNumber: q.pageNumber,
        pageSize: q.pageSize,
        search: q.search,
        recordStatus: q.recordStatus,
        lifecycleStatus: q.lifecycleStatus,
      }),
  );

  readonly canCreate = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.createFiscalYears),
  );
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editFiscalYears),
  );
  readonly canArchive = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.archiveFiscalYears),
  );
  readonly canRestore = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.restoreFiscalYears),
  );
  readonly canOpen = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.openFiscalYears),
  );
  readonly canBeginClosing = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.beginClosingFiscalYears),
  );
  readonly canClose = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.closeFiscalYears),
  );
  readonly canLock = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.lockFiscalYears),
  );
  readonly canReopen = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.reopenFiscalYears),
  );
  readonly canSetCurrent = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.setCurrentFiscalYears),
  );

  readonly views = computed(
    () =>
      [
        { id: 'grid' as const, icon: 'grid' as const, label: this.locale.translate('views.grid') },
        {
          id: 'cards' as const,
          icon: 'cards' as const,
          label: this.locale.translate('views.cards'),
        },
      ] as const,
  );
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
        r: this.recordStatus(),
        l: this.lifecycleFilter(),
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

  readonly columns = computed<readonly CollectionColumn<FiscalYearListItem>[]>(() => [
    { key: 'code', header: this.text('fields.code'), value: (r) => r.code },
    {
      key: 'name',
      header: this.locale.translate('fields.nameEn'),
      value: (r) => (this.locale.language().startsWith('ar') ? r.nameAr : r.nameEn),
    },
    { key: 'startDate', header: this.text('fields.startDate'), value: (r) => r.startDate },
    { key: 'endDate', header: this.text('fields.endDate'), value: (r) => r.endDate },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (r) => this.text('status.' + fiscalYearStatusKey(r.status)),
    },
    {
      key: 'current',
      header: this.text('fields.current'),
      value: (r) => (r.isCurrent ? '✓' : '—'),
    },
  ]);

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
    if (this.canArchive() && row.status === 1) {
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
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
  }

  text(key: string): string {
    return this.locale.translate('fiscalYears.' + key, 'accounting');
  }

  statusKey(status: FiscalYearListItem['status']): string {
    return fiscalYearStatusKey(status);
  }

  statusAccent(status: number): string {
    if (status === 2) return 'var(--success)';
    if (status === 3) return 'var(--warning)';
    if (status === 4 || status === 5) return 'var(--danger)';
    return 'var(--text-muted)';
  }

  chooseView(next: string): void {
    if (next === 'grid' || next === 'cards') this.view.set(next);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.searchValue.set(change.value.trim());
      this.pageNumber.set(1);
    }
  }

  openAdd(): void {
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
    this.editorMode.set('add');
  }

  async act(row: FiscalYearListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view' || action === 'edit') {
      this.editorMode.set(action);
      this.detail.set(null);
      this.pending.set(true);
      try {
        const res = await firstValueFrom(
          this.service
            .fiscalYearDetail(row.id)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.detail.set(res);
      } catch {
        this.error.set(this.text('messages.fetchError'));
      } finally {
        this.pending.set(false);
      }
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

  closeEditor(): void {
    this.editorMode.set(null);
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
  }

  async save(body: FiscalYearMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.detail();
      if (this.editorMode() === 'edit' && current) {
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
    } catch (err) {
      this.handleFailure(err, 'messages.updateError');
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
        await firstValueFrom(
          this.service
            .fiscalYearLifecycle(row.id, mode, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success(
          mode === 'set-current'
            ? 'fiscalYears.messages.currentChanged'
            : 'fiscalYears.messages.lifecycleChanged',
          'accounting',
          { code: row.code, status: mode },
        );
      }
      this.confirmMode.set(null);
      this.selected.set(null);
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err, 'messages.lifecycleError');
    } finally {
      this.pending.set(false);
    }
  }

  private handleFailure(err: unknown, key: string): void {
    const status = err instanceof HttpErrorResponse ? err.status : 0;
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
}
