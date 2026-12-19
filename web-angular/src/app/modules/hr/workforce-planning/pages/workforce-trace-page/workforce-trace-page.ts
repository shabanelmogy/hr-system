import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  NumericField,
  OptionSelect,
  PageHeader,
  StatusBadge,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import { workforceTraceAllowed } from '../../policy.public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import type { HiringTrace, PlanCommitmentRow } from '../../types/workforce-planning';

type RootKind = 'application' | 'offer' | 'employee';

@Component({
  selector: 'erp-workforce-trace-page',
  imports: [ActionButton, NumericField, OptionSelect, PageHeader, StatusBadge, WorkforceNav],
  templateUrl: './workforce-trace-page.html',
  styleUrl: './workforce-trace-page.scss',
})
export class WorkforceTracePage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly rootKind = signal<RootKind>('application');
  readonly rootId = signal('');
  readonly traceLoading = signal(false);
  readonly traceError = signal('');
  readonly trace = signal<HiringTrace | null>(null);
  readonly traceLoaded = signal(false);

  readonly fiscalYearId = signal('');
  readonly commitmentPage = signal(1);
  readonly commitmentPageSize = signal(10);
  readonly commitmentTotal = signal(0);
  readonly commitmentRows = signal<readonly PlanCommitmentRow[]>([]);
  readonly commitmentLoading = signal(false);
  readonly commitmentError = signal('');

  readonly fiscalYears = createScopedRead(
    this.actor,
    (actor) => workforceTraceAllowed(actor),
    () => this.service.fiscalYearLookup(),
  );

  readonly rootOptions = computed(() => [
    { value: 'application', label: this.text('application') },
    { value: 'offer', label: this.text('offer') },
    { value: 'employee', label: this.text('employee') },
  ]);

  readonly fiscalOptions = computed(() => {
    const s = this.fiscalYears.state();
    const isAr = this.locale.language().startsWith('ar');
    return s.kind === 'ready'
      ? s.data.map((y) => ({
          value: String(y.id),
          label: `${y.code} — ${isAr ? y.nameAr : y.nameEn}`,
        }))
      : [];
  });

  readonly nodeTitles = computed(() => {
    const current = this.trace();
    return new Map((current?.nodes ?? []).map((n) => [n.key, n.title]));
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('workforceTrace.' + key, 'hr-workforce');
  }

  setRootKind(value: string): void {
    if (value === 'application' || value === 'offer' || value === 'employee') {
      this.rootKind.set(value);
    }
  }

  async loadTrace(): Promise<void> {
    const id = Number(this.rootId());
    if (!Number.isInteger(id) || id <= 0) return;
    this.traceLoading.set(true);
    this.traceError.set('');
    this.traceLoaded.set(true);
    this.trace.set(null);
    try {
      const result = await firstValueFrom(
        this.service
          .trace(this.rootKind(), id)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.trace.set(result);
    } catch {
      this.traceError.set(this.text('fetchError'));
      this.notices.failure('workforceTrace.fetchError', 'hr-workforce');
    } finally {
      this.traceLoading.set(false);
    }
  }

  async loadCommitment(page = 1): Promise<void> {
    const id = Number(this.fiscalYearId());
    if (!Number.isInteger(id) || id <= 0) return;
    this.commitmentLoading.set(true);
    this.commitmentError.set('');
    this.commitmentPage.set(page);
    try {
      const result = await firstValueFrom(
        this.service
          .planCommitment({
            fiscalYearId: id,
            pageNumber: page,
            pageSize: this.commitmentPageSize(),
          })
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.commitmentRows.set(result.items);
      this.commitmentTotal.set(result.metaData.totalCount);
    } catch {
      this.commitmentError.set(this.text('fetchError'));
      this.notices.failure('workforceTrace.fetchError', 'hr-workforce');
    } finally {
      this.commitmentLoading.set(false);
    }
  }

  hasPrev(): boolean {
    return this.commitmentPage() > 1;
  }

  hasNext(): boolean {
    return this.commitmentPage() * this.commitmentPageSize() < this.commitmentTotal();
  }
}
