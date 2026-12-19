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
  envelopeAmendmentsAllowed,
  hasWorkforceGrant,
  workforceGrants,
} from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { EnvelopeAmendmentEditor } from '../../components/envelope-amendment-editor/envelope-amendment-editor';
import { WorkforceReasonDialog } from '../../components/workforce-reason-dialog/workforce-reason-dialog';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import type {
  EnvelopeAmendmentDetail,
  EnvelopeAmendmentListItem,
  EnvelopeAmendmentMutation,
  EnvelopeAmendmentQuery,
} from '../../types/workforce-planning';

type DialogMode = 'add' | 'view' | 'submit' | 'approve' | 'reject' | null;

@Component({
  selector: 'erp-envelope-amendments-page',
  imports: [
    CardList,
    CollectionCardTemplate,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    EnvelopeAmendmentEditor,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
    WorkforceNav,
    WorkforceReasonDialog,
  ],
  templateUrl: './envelope-amendments-page.html',
  styleUrl: './envelope-amendments-page.scss',
})
export class EnvelopeAmendmentsPage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly criteria = signal<EnvelopeAmendmentQuery>({
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'createdOn',
    sortDirection: 'desc',
    status: 'all',
  });
  readonly dialog = signal<DialogMode>(null);
  readonly selected = signal<EnvelopeAmendmentListItem | null>(null);
  readonly detail = signal<EnvelopeAmendmentDetail | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => envelopeAmendmentsAllowed(actor),
    ({ query }) => this.service.amendmentPage(query),
  );

  readonly envelopesRead = createScopedRead(
    this.actor,
    (actor) => envelopeAmendmentsAllowed(actor),
    () =>
      this.service.envelopePage({
        pageNumber: 1,
        pageSize: 50,
        sortBy: 'envelopeCode',
        sortDirection: 'asc',
      }),
  );

  readonly canCreate = computed(() =>
    hasWorkforceGrant(this.auth.readIdentity(), workforceGrants.createAmendments),
  );
  readonly canApprove = computed(() =>
    hasWorkforceGrant(this.auth.readIdentity(), workforceGrants.approveAmendments),
  );
  readonly envelopes = computed(() => {
    const s = this.envelopesRead.state();
    return s.kind === 'ready' ? s.data.items : [];
  });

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
    { value: 'draft', label: this.text('amendmentStatus.1') },
    { value: 'submitted', label: this.text('amendmentStatus.2') },
    { value: 'approved', label: this.text('amendmentStatus.3') },
    { value: 'rejected', label: this.text('amendmentStatus.4') },
  ]);

  readonly source = computed<CollectionSource<EnvelopeAmendmentListItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `envelope-amendments:${this.actor()?.companyId ?? ''}`,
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

  readonly columns = computed<readonly CollectionColumn<EnvelopeAmendmentListItem>[]>(() => [
    {
      key: 'envelopeCode',
      header: this.text('fields.envelope'),
      value: (row) => row.envelopeCode,
    },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (row) => this.text(`amendmentStatus.${row.status}`),
    },
    {
      key: 'additionalHeadcount',
      header: this.text('fields.additionalHeadcount'),
      value: (row) => `+${row.additionalHeadcount}`,
    },
    {
      key: 'additionalSalaryCost',
      header: this.text('fields.additionalSalaryCost'),
      value: (row) => `+${row.additionalSalaryCost.toLocaleString()}`,
    },
  ]);

  readonly id = (row: EnvelopeAmendmentListItem) => String(row.id);
  readonly label = (row: EnvelopeAmendmentListItem) => row.envelopeCode;

  readonly actions = (row: EnvelopeAmendmentListItem): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.canCreate() && (row.status === 1 || row.status === 4)) {
      list.push({ id: 'submit', label: this.text('actions.submit'), icon: 'forward' });
    }
    if (this.canApprove() && row.status === 2) {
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

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('staffing.' + key, 'hr-workforce');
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

  patch(next: Partial<EnvelopeAmendmentQuery>): void {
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

  async act(row: EnvelopeAmendmentListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view') {
      this.dialog.set('view');
      this.detail.set(null);
      this.pending.set(true);
      try {
        const res = await firstValueFrom(
          this.service
            .amendmentDetail(row.id)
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

  async create(body: EnvelopeAmendmentMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .createAmendment(body)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('staffing.messages.amendmentCreated', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err);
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
          .amendmentAction(row.id, mode, row.rowVersion)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success(
        mode === 'approve'
          ? 'staffing.messages.amendmentApproved'
          : 'staffing.messages.amendmentSubmitted',
        'hr-workforce',
      );
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err);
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
          .rejectAmendment(row.id, row.rowVersion, reason)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('staffing.messages.amendmentRejected', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err);
    } finally {
      this.pending.set(false);
    }
  }

  private handleFailure(err: unknown): void {
    const status = err instanceof HttpErrorResponse ? err.status : 0;
    if (status === 409) {
      this.notices.failure('staffing.messages.conflictReloaded', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
      return;
    }
    this.error.set(this.text('messages.lifecycleError'));
    this.notices.failure('staffing.messages.lifecycleError', 'hr-workforce');
  }
}
