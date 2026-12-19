import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  ActionButtonGroup,
  CollectionCell,
  CollectionColumnPipe,
  MyDataGrid,
  NumericField,
  OptionSelect,
  PageHeader,
  StatusBadge,
  type CollectionColumn,
  type CollectionSource,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  hasRecruitmentGrant,
  recruitmentAllowed,
  recruitmentGrants,
} from '../../policy.public-api';
import { RecruitmentReasonDialog } from '../../components/recruitment-reason-dialog/recruitment-reason-dialog';
import { RequisitionDialog } from '../../components/requisition-dialog/requisition-dialog';
import { OpeningDialog } from '../../components/opening-dialog/opening-dialog';
import { ApplicationDialog } from '../../components/application-dialog/application-dialog';
import { OfferDialog } from '../../components/offer-dialog/offer-dialog';
import { RecruitmentService } from '../../services/recruitment-service';
import type {
  EmploymentApplication,
  JobOffer,
  JobOpening,
  JobRequisition,
  RecruitmentSettings,
} from '../../types/recruitment';

type Tab = 'openings' | 'requisitions' | 'offers' | 'settings';
type ReasonMode =
  | { kind: 'rejectReq'; id: number }
  | { kind: 'pauseOpening'; id: number }
  | { kind: 'closeOpening'; id: number }
  | { kind: 'rejectApp'; id: number }
  | { kind: 'hireApp'; id: number }
  | { kind: 'rejectOffer'; id: number }
  | { kind: 'declineOffer'; id: number }
  | null;

@Component({
  selector: 'erp-recruitment-page',
  imports: [
    ActionButton,
    ActionButtonGroup,
    ApplicationDialog,
    CollectionCell,
    CollectionColumnPipe,
    MyDataGrid,
    NumericField,
    OfferDialog,
    OpeningDialog,
    OptionSelect,
    PageHeader,
    RecruitmentReasonDialog,
    RequisitionDialog,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './recruitment-page.html',
  styleUrl: './recruitment-page.scss',
})
export class RecruitmentPage {
  private readonly service = inject(RecruitmentService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [10, 25, 50] as const;
  readonly activeTab = signal<Tab>('openings');
  readonly pending = signal(false);
  readonly error = signal('');
  readonly selectedOpeningId = signal<number | null>(null);
  readonly reqDialogOpen = signal(false);
  readonly openingDialogOpen = signal(false);
  readonly appDialogOpen = signal(false);
  readonly offerAppId = signal<number | null>(null);
  readonly reasonMode = signal<ReasonMode>(null);

  readonly settingsCurrency = signal('EGP');
  readonly settingsExpiry = signal('14');
  readonly settingsProbation = signal('3');

  readonly dashboardRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.dashboard(),
  );
  readonly openingsRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.openings(1, 50),
  );
  readonly applicationsRead = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, openingId: this.selectedOpeningId() } : null;
    }),
    ({ actor }) => recruitmentAllowed(actor),
    ({ openingId }) => this.service.applications(1, 50, undefined, openingId ?? undefined),
  );
  readonly requisitionsRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.requisitions(1, 50),
  );
  readonly offersRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.offers(1, 50),
  );
  readonly settingsRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.settings(),
  );
  readonly staffingRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.staffingOptions(),
  );
  readonly branchesRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.branchLookup(),
  );
  readonly departmentsRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.departmentLookup(),
  );
  readonly positionsRead = createScopedRead(
    this.actor,
    (actor) => recruitmentAllowed(actor),
    () => this.service.positionLookup(),
  );

  readonly canCreateReq = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.createRequisitions),
  );
  readonly canReviewReq = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.reviewRequisitions),
  );
  readonly canCreateOpening = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.createOpenings),
  );
  readonly canManageApp = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.createApplications),
  );
  readonly canHire = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.hireCandidate),
  );
  readonly canCreateOffer = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.createOffers),
  );
  readonly canReviewOffer = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.reviewOffers),
  );
  readonly canEditSettings = computed(() =>
    hasRecruitmentGrant(this.actor(), recruitmentGrants.editSettings),
  );

  readonly dashboard = computed(() => {
    const s = this.dashboardRead.state();
    return s.kind === 'ready' ? s.data : null;
  });
  readonly openings = computed(() => {
    const s = this.openingsRead.state();
    return s.kind === 'ready' ? s.data.items : [];
  });
  readonly requisitions = computed(() => {
    const s = this.requisitionsRead.state();
    return s.kind === 'ready' ? s.data.items : [];
  });
  readonly staffingOptions = computed(() => {
    const s = this.staffingRead.state();
    return s.kind === 'ready' ? s.data : [];
  });
  readonly branches = computed(() => {
    const s = this.branchesRead.state();
    return s.kind === 'ready' ? s.data : [];
  });
  readonly departments = computed(() => {
    const s = this.departmentsRead.state();
    return s.kind === 'ready' ? s.data : [];
  });
  readonly positions = computed(() => {
    const s = this.positionsRead.state();
    return s.kind === 'ready' ? s.data : [];
  });

  readonly tabs = computed(
    () =>
      [
        { id: 'openings' as const, label: this.text('tabs.openings') },
        { id: 'requisitions' as const, label: this.text('tabs.requisitions') },
        { id: 'offers' as const, label: this.text('tabs.offers') },
        { id: 'settings' as const, label: this.text('tabs.settings') },
      ] as const,
  );

  readonly currencyOptions = computed(() => [
    { value: 'EGP', label: this.text('settings.currencies.egp') },
    { value: 'SAR', label: this.text('settings.currencies.sar') },
    { value: 'AED', label: this.text('settings.currencies.aed') },
    { value: 'USD', label: this.text('settings.currencies.usd') },
    { value: 'EUR', label: this.text('settings.currencies.eur') },
  ]);

  readonly applicationsSource = computed<CollectionSource<EmploymentApplication>>(() => {
    const query = {
      scopeKey: `recruitment-apps:${this.actor()?.companyId ?? ''}`,
      criteriaKey: String(this.selectedOpeningId() ?? 'all'),
      pageIndex: 0,
      pageSize: 50,
    };
    const s = this.applicationsRead.state();
    return s.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: s.data.items,
            total: s.data.metaData.totalCount,
            hasNextPage: false,
          },
        }
      : { query, kind: s.kind };
  });

  readonly requisitionsSource = computed<CollectionSource<JobRequisition>>(() => {
    const query = {
      scopeKey: `recruitment-reqs:${this.actor()?.companyId ?? ''}`,
      criteriaKey: 'all',
      pageIndex: 0,
      pageSize: 50,
    };
    const s = this.requisitionsRead.state();
    return s.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: s.data.items,
            total: s.data.metaData.totalCount,
            hasNextPage: false,
          },
        }
      : { query, kind: s.kind };
  });

  readonly offersSource = computed<CollectionSource<JobOffer>>(() => {
    const query = {
      scopeKey: `recruitment-offers:${this.actor()?.companyId ?? ''}`,
      criteriaKey: 'all',
      pageIndex: 0,
      pageSize: 50,
    };
    const s = this.offersRead.state();
    return s.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: s.data.items,
            total: s.data.metaData.totalCount,
            hasNextPage: false,
          },
        }
      : { query, kind: s.kind };
  });

  readonly appColumns = computed<readonly CollectionColumn<EmploymentApplication>[]>(() => [
    {
      key: 'candidateName',
      header: this.text('candidate.firstName'),
      value: (r) => r.candidateName,
    },
    { key: 'opening', header: this.text('openings.title'), value: (r) => r.openingNumber },
    { key: 'status', header: this.text('stages.applied'), value: (r) => String(r.status) },
    {
      key: 'interviews',
      header: this.text('stats.interviews'),
      value: (r) => String(r.interviewsCount),
    },
  ]);

  readonly reqColumns = computed<readonly CollectionColumn<JobRequisition>[]>(() => [
    {
      key: 'requisitionNumber',
      header: this.text('requisitions.title'),
      value: (r) => r.requisitionNumber,
    },
    {
      key: 'position',
      header: this.text('openings.position'),
      value: (r) =>
        this.locale.language().startsWith('ar') ? r.positionTitleAr : r.positionTitleEn,
    },
    {
      key: 'requested',
      header: this.text('requisitions.requestedPositions'),
      value: (r) => `${r.hiredPositions} / ${r.requestedPositions}`,
    },
    { key: 'status', header: this.text('status.open'), value: (r) => String(r.status) },
  ]);

  readonly offerColumns = computed<readonly CollectionColumn<JobOffer>[]>(() => [
    {
      key: 'candidateName',
      header: this.text('candidate.firstName'),
      value: (r) => r.candidateName,
    },
    {
      key: 'salary',
      header: this.text('offers.offeredSalary'),
      value: (r) => `${r.offeredSalary.toLocaleString()} ${r.currencyCode}`,
    },
    { key: 'startDate', header: this.text('offers.startDate'), value: (r) => r.startDate },
    { key: 'status', header: this.text('tabs.offers'), value: (r) => String(r.status) },
  ]);

  readonly appId = (r: EmploymentApplication) => String(r.id);
  readonly appLabel = (r: EmploymentApplication) => r.candidateName;
  readonly reqId = (r: JobRequisition) => String(r.id);
  readonly reqLabel = (r: JobRequisition) => r.requisitionNumber;
  readonly offerId = (r: JobOffer) => String(r.id);
  readonly offerLabel = (r: JobOffer) => r.candidateName;

  readonly appActions = (row: EmploymentApplication): readonly GridRowAction[] => {
    const list: GridRowAction[] = [];
    if (this.canCreateOffer() && row.status < 7) {
      list.push({ id: 'offer', label: this.text('actions.makeOffer'), icon: 'badge' });
    }
    if (this.canHire() && row.status === 8) {
      list.push({
        id: 'hire',
        label: this.text('actions.hireCandidate'),
        icon: 'check',
        tone: 'success',
      });
    }
    if (this.canManageApp() && row.status !== 10 && row.status !== 12) {
      list.push({
        id: 'reject',
        label: this.text('actions.rejectCandidate'),
        icon: 'close',
        tone: 'danger',
      });
    }
    return list;
  };

  readonly reqActions = (row: JobRequisition): readonly GridRowAction[] => {
    const list: GridRowAction[] = [];
    if (this.canCreateReq() && row.status === 1) {
      list.push({ id: 'submit', label: this.text('requisitions.submitBtn'), icon: 'forward' });
    }
    if (this.canReviewReq() && row.status === 2) {
      list.push({
        id: 'approve',
        label: this.text('requisitions.approveBtn'),
        icon: 'check',
        tone: 'success',
      });
      list.push({
        id: 'reject',
        label: this.text('requisitions.rejectBtn'),
        icon: 'close',
        tone: 'danger',
      });
    }
    return list;
  };

  readonly offerActions = (row: JobOffer): readonly GridRowAction[] => {
    const list: GridRowAction[] = [];
    if (this.canCreateOffer() && row.status === 1) {
      list.push({ id: 'submit', label: this.text('offers.actions.submit'), icon: 'forward' });
    }
    if (this.canReviewOffer() && row.status === 7) {
      list.push({
        id: 'approve',
        label: this.text('offers.actions.approve'),
        icon: 'check',
        tone: 'success',
      });
      list.push({
        id: 'reject',
        label: this.text('offers.actions.reject'),
        icon: 'close',
        tone: 'danger',
      });
    }
    if (this.canCreateOffer() && row.status === 8) {
      list.push({ id: 'issue', label: this.text('offers.actions.issue'), icon: 'forward' });
    }
    return list;
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-recruitment'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('recruitment.' + key, 'hr-recruitment');
  }

  selectOpening(id: number): void {
    this.selectedOpeningId.update((prev) => (prev === id ? null : id));
  }

  openingStatusLabel(status: number): string {
    return this.text(
      status === 2
        ? 'status.open'
        : status === 3
          ? 'status.paused'
          : status === 5
            ? 'status.closed'
            : 'status.draft',
    );
  }

  reqStatusLabel(status: number): string {
    return this.text(
      status === 3
        ? 'requisitionStatus.approved'
        : status === 2
          ? 'requisitionStatus.pending'
          : status === 4
            ? 'requisitionStatus.rejected'
            : 'requisitionStatus.draft',
    );
  }

  offerStatusLabel(status: number): string {
    const map: Record<number, string> = {
      1: 'Draft',
      2: 'Issued',
      3: 'Accepted',
      4: 'Declined',
      5: 'Withdrawn',
      6: 'Expired',
      7: 'PendingApproval',
      8: 'Approved',
    };
    return this.text('offers.status.' + (map[status] ?? 'Draft'));
  }

  refreshAll(): void {
    this.dashboardRead.refresh();
    this.openingsRead.refresh();
    this.applicationsRead.refresh();
    this.requisitionsRead.refresh();
    this.offersRead.refresh();
    this.settingsRead.refresh();
  }

  private async run(work: () => Promise<unknown>, successKey: string): Promise<void> {
    this.pending.set(true);
    this.error.set('');
    try {
      await work();
      this.notices.success(successKey, 'hr-recruitment');
      this.refreshAll();
    } catch {
      this.error.set(this.text('settings.loadFailed'));
      this.notices.failure('errorDialog.message');
    } finally {
      this.pending.set(false);
    }
  }

  async createRequisition(body: Record<string, unknown>): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(
        this.service
          .createRequisition(body)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.reqDialogOpen.set(false);
    }, 'recruitment.requisitions.createdDraftSuccess');
  }

  async createOpening(body: Record<string, unknown>): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(
        this.service.createOpening(body).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.openingDialogOpen.set(false);
    }, 'recruitment.openings.createdSuccess');
  }

  async submitNewApplication(payload: {
    candidate: Record<string, unknown>;
    application: Record<string, unknown>;
  }): Promise<void> {
    await this.run(async () => {
      const candidate = await firstValueFrom(
        this.service
          .createCandidate(payload.candidate)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      await firstValueFrom(
        this.service
          .submitApplication({ ...payload.application, candidateId: candidate.id })
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.appDialogOpen.set(false);
    }, 'recruitment.applications.submittedSuccess');
  }

  async createOffer(body: Record<string, unknown>): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(
        this.service.createOffer(body).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.offerAppId.set(null);
    }, 'recruitment.offers.offerCreatedSuccess');
  }

  async actOpening(row: JobOpening, action: 'open' | 'pause' | 'close'): Promise<void> {
    if (action === 'open') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .openingAction(row.id, 'open')
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.openings.createdSuccess',
      );
      return;
    }
    this.reasonMode.set({
      kind: action === 'pause' ? 'pauseOpening' : 'closeOpening',
      id: row.id,
    });
  }

  actApp(row: EmploymentApplication, action: string): void {
    if (action === 'offer') {
      this.offerAppId.set(row.id);
    } else if (action === 'hire') {
      this.reasonMode.set({ kind: 'hireApp', id: row.id });
    } else if (action === 'reject') {
      this.reasonMode.set({ kind: 'rejectApp', id: row.id });
    }
  }

  async actReq(row: JobRequisition, action: string): Promise<void> {
    if (action === 'submit' || action === 'approve') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .requisitionAction(row.id, action)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        action === 'approve'
          ? 'recruitment.requisitions.approvedSuccess'
          : 'recruitment.requisitions.submittedSuccess',
      );
    } else if (action === 'reject') {
      this.reasonMode.set({ kind: 'rejectReq', id: row.id });
    }
  }

  async actOffer(row: JobOffer, action: string): Promise<void> {
    if (action === 'submit' || action === 'approve' || action === 'issue') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .offerAction(row.id, action)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.offers.offerSubmittedSuccess',
      );
    } else if (action === 'reject') {
      this.reasonMode.set({ kind: 'rejectOffer', id: row.id });
    }
  }

  reasonTitle(): string {
    const mode = this.reasonMode();
    if (!mode) return '';
    if (mode.kind === 'hireApp') return this.text('hire.confirmTitle');
    if (mode.kind === 'rejectReq') return this.text('requisitions.rejectDialogTitle');
    if (mode.kind === 'rejectOffer') return this.text('offers.rejectApproval');
    return this.text('actions.rejectCandidate');
  }

  reasonField(): string {
    const mode = this.reasonMode();
    return mode?.kind === 'hireApp'
      ? this.text('hire.employeeNumber')
      : this.text('requisitions.rejectReasonLabel');
  }

  async confirmReason(value: string): Promise<void> {
    const mode = this.reasonMode();
    if (!mode) return;
    this.reasonMode.set(null);
    if (mode.kind === 'rejectReq') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .requisitionAction(mode.id, 'reject', value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.requisitions.rejectedSuccess',
      );
    } else if (mode.kind === 'pauseOpening') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .openingAction(mode.id, 'pause', value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.openings.createdSuccess',
      );
    } else if (mode.kind === 'closeOpening') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .openingAction(mode.id, 'close', value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.openings.createdSuccess',
      );
    } else if (mode.kind === 'rejectApp') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .rejectApplication(mode.id, value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.pipeline.rejectSuccess',
      );
    } else if (mode.kind === 'hireApp') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .hireApplication(mode.id, value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.pipeline.hireSuccess',
      );
    } else if (mode.kind === 'rejectOffer' || mode.kind === 'declineOffer') {
      await this.run(
        () =>
          firstValueFrom(
            this.service
              .offerAction(mode.id, mode.kind === 'rejectOffer' ? 'reject' : 'decline', value)
              .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
          ),
        'recruitment.offers.offerCreatedSuccess',
      );
    }
  }

  async saveSettings(): Promise<void> {
    const s = this.settingsRead.state();
    if (s.kind !== 'ready') return;
    const next: RecruitmentSettings = {
      ...s.data,
      general: {
        ...s.data.general,
        defaultCurrency: this.settingsCurrency(),
        offerExpiryDays: Number(this.settingsExpiry()) || 14,
        defaultProbationMonths: Number(this.settingsProbation()) || 3,
      },
    };
    await this.run(
      () =>
        firstValueFrom(
          this.service
            .updateSettings(next)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        ),
      'recruitment.settings.savedSuccess',
    );
  }
}
