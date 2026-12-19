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
  staffingRequestsAllowed,
  workforceGrants,
} from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { StaffingRequestEditor } from '../../components/staffing-request-editor/staffing-request-editor';
import { WorkforceReasonDialog } from '../../components/workforce-reason-dialog/workforce-reason-dialog';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import type {
  StaffingRequestCloseReason,
  StaffingRequestDetail,
  StaffingRequestListItem,
  StaffingRequestMutation,
  StaffingRequestQuery,
} from '../../types/workforce-planning';

type DialogMode = 'add' | 'view' | 'submit' | 'approve' | 'reject' | 'close' | null;

@Component({
  selector: 'erp-staffing-requests-page',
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
    StaffingRequestEditor,
    StatusBadge,
    UiTextPipe,
    WorkforceNav,
    WorkforceReasonDialog,
  ],
  templateUrl: './staffing-requests-page.html',
  styleUrl: './staffing-requests-page.scss',
})
export class StaffingRequestsPage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly criteria = signal<StaffingRequestQuery>({
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'createdOn',
    sortDirection: 'desc',
    status: 'all',
  });
  readonly dialog = signal<DialogMode>(null);
  readonly selected = signal<StaffingRequestListItem | null>(null);
  readonly detail = signal<StaffingRequestDetail | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => staffingRequestsAllowed(actor),
    ({ query }) => this.service.staffingRequestPage(query),
  );

  readonly envelopesRead = createScopedRead(
    this.actor,
    (actor) => staffingRequestsAllowed(actor),
    () =>
      this.service.envelopePage({
        pageNumber: 1,
        pageSize: 50,
        sortBy: 'envelopeCode',
        sortDirection: 'asc',
      }),
  );

  readonly canCreate = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.createStaffing),
  );
  readonly canApprove = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.approveStaffing),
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
    { value: 'draft', label: this.text('status.1') },
    { value: 'submitted', label: this.text('status.2') },
    { value: 'approved', label: this.text('status.3') },
    { value: 'rejected', label: this.text('status.4') },
    { value: 'closed', label: this.text('status.5') },
  ]);
  readonly closeOptions = computed(() => [
    { value: '1', label: this.text('closeReason.1') },
    { value: '2', label: this.text('closeReason.2') },
    { value: '3', label: this.text('closeReason.3') },
  ]);

  readonly source = computed<CollectionSource<StaffingRequestListItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `staffing-requests:${this.actor()?.companyId ?? ''}`,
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

  readonly columns = computed<readonly CollectionColumn<StaffingRequestListItem>[]>(() => [
    { key: 'envelopeCode', header: this.text('fields.envelope'), value: (r) => r.envelopeCode },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (r) => this.text(`status.${r.status}`),
    },
    {
      key: 'requestedHeadcount',
      header: this.text('fields.requestedHeadcount'),
      value: (r) => String(r.requestedHeadcount),
    },
    {
      key: 'remainingAllocatable',
      header: this.text('fields.remainingAllocatable'),
      value: (r) => String(r.remainingAllocatable),
    },
    {
      key: 'totalReservedCost',
      header: this.text('fields.totalReservedCost'),
      value: (r) => r.totalReservedCost.toLocaleString(),
    },
    {
      key: 'targetStartDate',
      header: this.text('fields.targetStartDate'),
      value: (r) => r.targetStartDate,
    },
  ]);

  readonly id = (row: StaffingRequestListItem) => String(row.id);
  readonly label = (row: StaffingRequestListItem) => row.envelopeCode;

  readonly actions = (row: StaffingRequestListItem): readonly GridRowAction[] => {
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
    if (this.canCreate() && row.status === 3) {
      list.push({
        id: 'close',
        label: this.text('actions.close'),
        icon: 'archive',
        tone: 'warning',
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

  patch(next: Partial<StaffingRequestQuery>): void {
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

  async act(row: StaffingRequestListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view') {
      this.dialog.set('view');
      this.detail.set(null);
      this.pending.set(true);
      try {
        const res = await firstValueFrom(
          this.service
            .staffingRequestDetail(row.id)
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
    if (action === 'submit' || action === 'approve' || action === 'reject' || action === 'close') {
      this.dialog.set(action);
    }
  }

  closeDialog(): void {
    this.dialog.set(null);
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
  }

  async create(body: StaffingRequestMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .createStaffingRequest(body)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('staffing.messages.created', 'hr-workforce');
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
          .staffingRequestAction(row.id, mode, row.rowVersion)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success(
        mode === 'approve' ? 'staffing.messages.approved' : 'staffing.messages.submitted',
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
          .rejectStaffingRequest(row.id, row.rowVersion, reason)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('staffing.messages.rejected', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
    } catch (err) {
      this.handleFailure(err);
    } finally {
      this.pending.set(false);
    }
  }

  async confirmClose(reasonValue: string): Promise<void> {
    const row = this.selected();
    if (!row) return;
    this.pending.set(true);
    try {
      await firstValueFrom(
        this.service
          .closeStaffingRequest(
            row.id,
            row.rowVersion,
            Number(reasonValue) as StaffingRequestCloseReason,
          )
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('staffing.messages.closed', 'hr-workforce');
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
