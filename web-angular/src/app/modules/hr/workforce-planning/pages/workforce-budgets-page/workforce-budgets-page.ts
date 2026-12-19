import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  CardList,
  CollectionCardTemplate,
  CollectionCardFooter,
  CollectionCardHeader,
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
import {
  hasWorkforceGrant,
  workforceBudgetsAllowed,
  workforceGrants,
} from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { WorkforceBudgetEditor } from '../../components/workforce-budget-editor/workforce-budget-editor';
import { WorkforceReasonDialog } from '../../components/workforce-reason-dialog/workforce-reason-dialog';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import {
  budgetStatusKey,
  type WorkforceBudgetDetail,
  type WorkforceBudgetListItem,
  type WorkforceBudgetMutation,
  type WorkforceBudgetQuery,
} from '../../types/workforce-planning';

type DialogMode = 'add' | 'edit' | 'view' | 'submit' | 'approve' | 'reject' | null;

@Component({
  selector: 'erp-workforce-budgets-page',
  imports: [
    CardList,
    CollectionCardTemplate,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
    WorkforceBudgetEditor,
    WorkforceNav,
    WorkforceReasonDialog,
  ],
  templateUrl: './workforce-budgets-page.html',
  styleUrl: './workforce-budgets-page.scss',
})
export class WorkforceBudgetsPage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly criteria = signal<WorkforceBudgetQuery>({
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'createdOn',
    sortDirection: 'desc',
    status: 'all',
  });
  readonly dialog = signal<DialogMode>(null);
  readonly selected = signal<WorkforceBudgetListItem | null>(null);
  readonly detail = signal<WorkforceBudgetDetail | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => workforceBudgetsAllowed(actor),
    ({ query }) => this.service.budgetPage(query),
  );
  readonly sourcePlansRead = createScopedRead(
    this.actor,
    (actor) => workforceBudgetsAllowed(actor),
    () => this.service.budgetSourcePlans(),
  );

  readonly sourcePlans = computed(() => {
    const s = this.sourcePlansRead.state();
    return s.kind === 'ready' ? s.data.items : [];
  });

  readonly canCreate = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.createBudgets),
  );
  readonly canEdit = computed(() => hasWorkforceGrant(this.actor(), workforceGrants.editBudgets));
  readonly canSubmit = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.submitBudgets),
  );
  readonly canReview = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.reviewBudgets),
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
  readonly statusOptions = computed(() => [
    { value: 'all', label: this.locale.translate('common.all') },
    { value: 'draft', label: this.text('status.draft') },
    { value: 'submitted', label: this.text('status.submitted') },
    { value: 'approved', label: this.text('status.approved') },
    { value: 'rejected', label: this.text('status.rejected') },
    { value: 'superseded', label: this.text('status.superseded') },
    { value: 'closed', label: this.text('status.closed') },
  ]);

  readonly source = computed<CollectionSource<WorkforceBudgetListItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `workforce-budgets:${this.actor()?.companyId ?? ''}`,
      criteriaKey: JSON.stringify(criteria),
      pageIndex: criteria.pageNumber - 1,
      pageSize: criteria.pageSize,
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

  readonly columns = computed<readonly CollectionColumn<WorkforceBudgetListItem>[]>(() => [
    { key: 'budgetCode', header: this.text('fields.budgetCode'), value: (r) => r.budgetCode },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (r) => this.text('status.' + budgetStatusKey(r.status)),
    },
    {
      key: 'headcount',
      header: this.text('fields.headcount'),
      value: (r) => String(r.totalAuthorizedHeadcount),
    },
    {
      key: 'grandTotal',
      header: this.text('fields.grandTotal'),
      value: (r) => `${r.grandTotalBudget.toLocaleString()} ${r.currencyCode}`,
    },
  ]);

  readonly id = (row: WorkforceBudgetListItem) => String(row.id);
  readonly label = (row: WorkforceBudgetListItem) => row.budgetCode;

  readonly actions = (row: WorkforceBudgetListItem): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.canEdit() && (row.status === 1 || row.status === 4)) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.canSubmit() && (row.status === 1 || row.status === 4)) {
      list.push({ id: 'submit', label: this.text('actions.submit'), icon: 'forward' });
    }
    if (this.canReview() && row.status === 2) {
      list.push({
        id: 'approve',
        label: this.text('actions.approve'),
        icon: 'check',
        tone: 'success',
      });
      list.push({
        id: 'reject',
        label: this.text('actions.reject'),
        icon: 'close',
        tone: 'danger',
      });
    }
    return list;
  };

  readonly editorMode = computed<'add' | 'edit' | 'view'>(() => {
    const d = this.dialog();
    return d === 'edit' ? 'edit' : d === 'view' ? 'view' : 'add';
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('workforceBudget.' + key, 'hr-workforce');
  }

  statusKey(status: WorkforceBudgetListItem['status']): string {
    return budgetStatusKey(status);
  }

  statusAccent(status: number): string {
    if (status === 3) return 'var(--success)';
    if (status === 4) return 'var(--danger)';
    if (status === 2) return 'var(--warning)';
    return 'var(--text-muted)';
  }

  chooseView(next: string): void {
    if (next === 'grid' || next === 'cards') this.view.set(next);
  }

  patch(next: Partial<WorkforceBudgetQuery>): void {
    this.criteria.update((prev) => ({ ...prev, ...next }));
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.patch({ search: change.value.trim(), pageNumber: 1 });
  }

  openAdd(): void {
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
    this.dialog.set('add');
  }

  async act(row: WorkforceBudgetListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view' || action === 'edit') {
      this.dialog.set(action);
      this.detail.set(null);
      this.pending.set(true);
      try {
        const res = await firstValueFrom(
          this.service
            .budgetDetail(row.id)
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
    if (action === 'submit' || action === 'approve' || action === 'reject') {
      this.dialog.set(action);
    }
  }

  closeDialog(): void {
    this.dialog.set(null);
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
  }

  async save(body: WorkforceBudgetMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.detail();
      if (this.dialog() === 'edit' && current) {
        await firstValueFrom(
          this.service
            .updateBudget(current.id, {
              currencyCode: body.currencyCode,
              lines: body.lines,
              rowVersion: current.rowVersion,
            })
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('workforceBudget.messages.updated', 'hr-workforce', {
          code: current.budgetCode,
        });
      } else {
        await firstValueFrom(
          this.service.createBudget(body).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('workforceBudget.messages.created', 'hr-workforce', {
          code: body.budgetCode,
        });
      }
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err, 'messages.updateError');
    } finally {
      this.pending.set(false);
    }
  }

  async confirmAction(): Promise<void> {
    const row = this.selected();
    const mode = this.dialog();
    if (!row || (mode !== 'submit' && mode !== 'approve')) return;
    this.pending.set(true);
    try {
      await firstValueFrom(
        this.service
          .budgetAction(row.id, mode, row.rowVersion)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success(
        mode === 'approve'
          ? 'workforceBudget.messages.approved'
          : 'workforceBudget.messages.submitted',
        'hr-workforce',
        { code: row.budgetCode },
      );
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err, 'messages.lifecycleError');
    } finally {
      this.pending.set(false);
    }
  }

  async confirmReject(reason: string): Promise<void> {
    const row = this.selected();
    if (!row) return;
    this.pending.set(true);
    try {
      await firstValueFrom(
        this.service
          .rejectBudget(row.id, row.rowVersion, reason)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('workforceBudget.messages.rejected', 'hr-workforce', {
        code: row.budgetCode,
      });
      this.closeDialog();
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
      this.notices.failure('workforceBudget.messages.conflictReloaded', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
      return;
    }
    this.error.set(this.text(key));
    this.notices.failure('workforceBudget.' + key, 'hr-workforce');
  }
}
