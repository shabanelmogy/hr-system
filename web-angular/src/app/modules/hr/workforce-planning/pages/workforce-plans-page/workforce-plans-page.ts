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
import { hasWorkforceGrant, workforceGrants, workforcePlansAllowed } from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { WorkforcePlanEditor } from '../../components/workforce-plan-editor/workforce-plan-editor';
import { WorkforceReasonDialog } from '../../components/workforce-reason-dialog/workforce-reason-dialog';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import {
  planStatusKey,
  type WorkforcePlanDetail,
  type WorkforcePlanListItem,
  type WorkforcePlanMutation,
  type WorkforcePlanQuery,
} from '../../types/workforce-planning';

type DialogMode =
  | 'add'
  | 'edit'
  | 'view'
  | 'submit'
  | 'beginReview'
  | 'approve'
  | 'reject'
  | 'createRevision'
  | 'archive'
  | 'restore'
  | null;

@Component({
  selector: 'erp-workforce-plans-page',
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
    WorkforceNav,
    WorkforcePlanEditor,
    WorkforceReasonDialog,
  ],
  templateUrl: './workforce-plans-page.html',
  styleUrl: './workforce-plans-page.scss',
})
export class WorkforcePlansPage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly criteria = signal<WorkforcePlanQuery>({
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'createdOn',
    sortDirection: 'desc',
    recordStatus: 'active',
    status: 'all',
  });
  readonly dialog = signal<DialogMode>(null);
  readonly selected = signal<WorkforcePlanListItem | null>(null);
  readonly detail = signal<WorkforcePlanDetail | null>(null);
  readonly pending = signal(false);
  readonly error = signal('');

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => workforcePlansAllowed(actor),
    ({ query }) => this.service.planPage(query),
  );
  readonly fiscalYearsRead = createScopedRead(
    this.actor,
    (actor) => workforcePlansAllowed(actor),
    () => this.service.fiscalYearLookup(),
  );
  readonly positionsRead = createScopedRead(
    this.actor,
    (actor) => workforcePlansAllowed(actor),
    () => this.service.positionLookup(),
  );
  readonly branchesRead = createScopedRead(
    this.actor,
    (actor) => workforcePlansAllowed(actor),
    () => this.service.branchLookup(),
  );

  readonly fiscalYears = computed(() => {
    const s = this.fiscalYearsRead.state();
    return s.kind === 'ready' ? s.data : [];
  });
  readonly positions = computed(() => {
    const s = this.positionsRead.state();
    return s.kind === 'ready' ? s.data : [];
  });
  readonly branches = computed(() => {
    const s = this.branchesRead.state();
    return s.kind === 'ready' ? s.data : [];
  });

  readonly canCreate = computed(() => hasWorkforceGrant(this.actor(), workforceGrants.createPlans));
  readonly canEdit = computed(() => hasWorkforceGrant(this.actor(), workforceGrants.editPlans));
  readonly canArchive = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.archivePlans),
  );
  readonly canRestore = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.restorePlans),
  );
  readonly canApprove = computed(() =>
    hasWorkforceGrant(this.actor(), workforceGrants.approvePlans),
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
    { value: 'underReview', label: this.text('status.underReview') },
    { value: 'approved', label: this.text('status.approved') },
    { value: 'rejected', label: this.text('status.rejected') },
    { value: 'superseded', label: this.text('status.superseded') },
  ]);
  readonly recordOptions = computed(() => [
    { value: 'active', label: this.text('recordStatus.active') },
    { value: 'archived', label: this.text('recordStatus.archived') },
    { value: 'all', label: this.text('recordStatus.all') },
  ]);

  readonly source = computed<CollectionSource<WorkforcePlanListItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `workforce-plans:${this.actor()?.companyId ?? ''}`,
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

  readonly columns = computed<readonly CollectionColumn<WorkforcePlanListItem>[]>(() => [
    { key: 'planCode', header: this.text('fields.planCode'), value: (r) => r.planCode },
    {
      key: 'title',
      header: this.text('fields.titleEn'),
      value: (r) => (this.locale.language().startsWith('ar') ? r.titleAr : r.titleEn),
    },
    {
      key: 'status',
      header: this.text('fields.status'),
      value: (r) => this.text('status.' + planStatusKey(r.status)),
    },
    {
      key: 'revision',
      header: this.text('fields.revision'),
      value: (r) => String(r.revisionNumber),
    },
    {
      key: 'plannedHiringSlots',
      header: this.text('fields.plannedHiringSlots'),
      value: (r) => String(r.plannedHiringSlots),
    },
  ]);

  readonly id = (row: WorkforcePlanListItem) => String(row.id);
  readonly label = (row: WorkforcePlanListItem) => row.planCode;

  readonly actions = (row: WorkforcePlanListItem): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (row.isDeleted) {
      if (this.canRestore()) {
        list.push({
          id: 'restore',
          label: this.text('actions.restore'),
          icon: 'restore',
          tone: 'success',
        });
      }
      return list;
    }
    if (this.canEdit() && (row.status === 1 || row.status === 5)) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
      list.push({ id: 'submit', label: this.text('actions.submit'), icon: 'forward' });
    }
    if (this.canApprove() && row.status === 2) {
      list.push({ id: 'beginReview', label: this.text('actions.beginReview'), icon: 'assessment' });
    }
    if (this.canApprove() && row.status === 3) {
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
    if (this.canCreate() && (row.status === 4 || row.status === 6)) {
      list.push({
        id: 'createRevision',
        label: this.text('actions.createRevision'),
        icon: 'dataset',
      });
    }
    if (this.canArchive() && (row.status === 1 || row.status === 5)) {
      list.push({
        id: 'archive',
        label: this.text('actions.archive'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    return list;
  };

  readonly editorMode = computed<'add' | 'edit' | 'view'>(() => {
    const d = this.dialog();
    return d === 'edit' ? 'edit' : d === 'view' ? 'view' : 'add';
  });

  readonly confirmMode = computed(() => {
    const d = this.dialog();
    return d === 'submit' ||
      d === 'beginReview' ||
      d === 'approve' ||
      d === 'createRevision' ||
      d === 'archive' ||
      d === 'restore'
      ? d
      : null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('workforcePlanning.' + key, 'hr-workforce');
  }

  statusKey(status: WorkforcePlanListItem['status']): string {
    return planStatusKey(status);
  }

  statusAccent(status: number): string {
    if (status === 4) return 'var(--success)';
    if (status === 5) return 'var(--danger)';
    if (status === 2 || status === 3) return 'var(--warning)';
    return 'var(--text-muted)';
  }

  chooseView(next: string): void {
    if (next === 'grid' || next === 'cards') this.view.set(next);
  }

  patch(next: Partial<WorkforcePlanQuery>): void {
    this.criteria.update((prev) => ({ ...prev, ...next }));
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.patch({ search: change.value.trim(), pageNumber: 1 });
  }

  setRecordStatus(value: string): void {
    if (value === 'active' || value === 'archived' || value === 'all') {
      this.patch({ recordStatus: value, pageNumber: 1 });
    }
  }

  openAdd(): void {
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
    this.dialog.set('add');
  }

  async act(row: WorkforcePlanListItem, action: string): Promise<void> {
    this.selected.set(row);
    this.error.set('');
    if (action === 'view' || action === 'edit') {
      this.dialog.set(action);
      this.detail.set(null);
      this.pending.set(true);
      try {
        const res = await firstValueFrom(
          this.service.planDetail(row.id).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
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
      action === 'submit' ||
      action === 'beginReview' ||
      action === 'approve' ||
      action === 'reject' ||
      action === 'createRevision' ||
      action === 'archive' ||
      action === 'restore'
    ) {
      this.dialog.set(action);
    }
  }

  closeDialog(): void {
    this.dialog.set(null);
    this.selected.set(null);
    this.detail.set(null);
    this.error.set('');
  }

  async save(body: WorkforcePlanMutation): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      const current = this.detail();
      if (this.dialog() === 'edit' && current) {
        await firstValueFrom(
          this.service
            .updatePlan(current.id, {
              titleEn: body.titleEn,
              titleAr: body.titleAr,
              description: body.description,
              lines: body.lines,
              rowVersion: current.rowVersion,
            })
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('workforcePlanning.messages.updated', 'hr-workforce', {
          code: current.planCode,
        });
      } else {
        await firstValueFrom(
          this.service.createPlan(body).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('workforcePlanning.messages.created', 'hr-workforce', {
          code: body.planCode,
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

  async confirm(): Promise<void> {
    const row = this.selected();
    const mode = this.confirmMode();
    if (!row || !mode) return;
    this.pending.set(true);
    try {
      if (mode === 'archive') {
        await firstValueFrom(
          this.service
            .archivePlan(row.id, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        this.notices.success('workforcePlanning.messages.archived', 'hr-workforce');
      } else {
        const endpoint =
          mode === 'beginReview' ? 'begin-review' : mode === 'createRevision' ? 'revisions' : mode;
        const updated = await firstValueFrom(
          this.service
            .planAction(row.id, endpoint, row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        const msgKey =
          mode === 'submit'
            ? 'submitted'
            : mode === 'beginReview'
              ? 'reviewStarted'
              : mode === 'approve'
                ? 'approved'
                : mode === 'restore'
                  ? 'restored'
                  : 'revisionCreated';
        this.notices.success('workforcePlanning.messages.' + msgKey, 'hr-workforce', {
          code: updated.planCode,
          revision: updated.revisionNumber,
        });
      }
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
          .rejectPlan(row.id, row.rowVersion, reason)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('workforcePlanning.messages.rejected', 'hr-workforce', {
        code: row.planCode,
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
      this.notices.failure('workforcePlanning.messages.conflictReloaded', 'hr-workforce');
      this.closeDialog();
      this.read.refresh();
      return;
    }
    this.error.set(this.text(key));
    this.notices.failure('workforcePlanning.' + key, 'hr-workforce');
  }
}
