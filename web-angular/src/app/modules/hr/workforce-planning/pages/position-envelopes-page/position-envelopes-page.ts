import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead } from '../../../../../shared/data/public-api';
import {
  CardList,
  CollectionCardTemplate,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCell,
  CollectionColumnPipe,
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
import { positionEnvelopesAllowed } from '../../policy.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import { WorkforceNav } from '../../components/workforce-nav/workforce-nav';
import { PositionEnvelopeDetails } from '../../components/position-envelope-details/position-envelope-details';
import { WorkforcePlanningService } from '../../services/workforce-planning-service';
import type {
  PositionEnvelopeDetail,
  PositionEnvelopeListItem,
  PositionEnvelopeQuery,
} from '../../types/workforce-planning';

@Component({
  selector: 'erp-position-envelopes-page',
  imports: [
    CardList,
    CollectionCardTemplate,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCell,
    CollectionColumnPipe,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    PositionEnvelopeDetails,
    RowActions,
    StatusBadge,
    WorkforceNav,
  ],
  templateUrl: './position-envelopes-page.html',
  styleUrl: './position-envelopes-page.scss',
})
export class PositionEnvelopesPage {
  private readonly service = inject(WorkforcePlanningService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lifetime = new AbortController();
  private readonly actor = computed(() => this.auth.readIdentity());

  readonly pageSizes = [5, 10, 25, 50] as const;
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly criteria = signal<PositionEnvelopeQuery>({
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'createdOn',
    sortDirection: 'desc',
  });
  readonly fiscalYearFilter = signal('');
  readonly detailsOpen = signal(false);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  readonly selectedDetail = signal<PositionEnvelopeDetail | null>(null);

  readonly fiscalYears = createScopedRead(
    this.actor,
    (actor) => positionEnvelopesAllowed(actor),
    () => this.service.fiscalYearLookup(),
  );

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => positionEnvelopesAllowed(actor),
    ({ query }) => this.service.envelopePage(query),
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

  readonly fiscalOptions = computed(() => {
    const state = this.fiscalYears.state();
    const isAr = this.locale.language().startsWith('ar');
    return [
      { value: '', label: this.locale.translate('common.all') },
      ...(state.kind === 'ready'
        ? state.data.map((y) => ({
            value: String(y.id),
            label: `${y.code} — ${isAr ? y.nameAr : y.nameEn}`,
          }))
        : []),
    ];
  });

  readonly source = computed<CollectionSource<PositionEnvelopeListItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `position-envelopes:${this.actor()?.companyId ?? ''}`,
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

  readonly columns = computed<readonly CollectionColumn<PositionEnvelopeListItem>[]>(() => [
    {
      key: 'envelopeCode',
      header: this.text('fields.envelopeCode'),
      sortable: true,
      value: (row) => row.envelopeCode,
    },
    {
      key: 'headcount',
      header: this.text('fields.headcountCapacity'),
      value: (row) => `${row.availableHeadcount} / ${row.authorizedHeadcount}`,
    },
    {
      key: 'salary',
      header: this.text('fields.salaryCapacity'),
      value: (row) =>
        `${row.availableSalaryBudget.toLocaleString()} / ${row.authorizedSalaryBudget.toLocaleString()} ${row.currencyCode}`,
    },
    {
      key: 'currency',
      header: this.text('fields.currency'),
      value: (row) => row.currencyCode,
    },
  ]);

  readonly id = (row: PositionEnvelopeListItem) => String(row.id);
  readonly label = (row: PositionEnvelopeListItem) => row.envelopeCode;

  readonly actions = (_row: PositionEnvelopeListItem): readonly GridRowAction[] => [
    {
      id: 'view',
      label: this.locale.translate('actions.view'),
      icon: 'view',
    },
  ];

  constructor() {
    this.destroyRef.onDestroy(() => this.lifetime.abort());
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-workforce'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('envelopes.' + key, 'hr-workforce');
  }

  chooseView(next: string): void {
    if (next === 'grid' || next === 'cards') this.view.set(next);
  }

  patch(next: Partial<PositionEnvelopeQuery>): void {
    this.criteria.update((prev) => ({ ...prev, ...next }));
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.patch({ search: change.value.trim(), pageNumber: 1 });
    }
  }

  filterFiscalYear(value: string): void {
    this.fiscalYearFilter.set(value);
    const id = Number(value);
    this.criteria.update((prev) => {
      const { fiscalYearId: _ignored, ...rest } = prev;
      return id > 0 ? { ...rest, fiscalYearId: id, pageNumber: 1 } : { ...rest, pageNumber: 1 };
    });
  }

  async openDetails(row: PositionEnvelopeListItem): Promise<void> {
    this.detailsOpen.set(true);
    this.detailLoading.set(true);
    this.detailError.set('');
    this.selectedDetail.set(null);
    try {
      const detail = await firstValueFrom(
        this.service
          .envelopeDetail(row.id)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.selectedDetail.set(detail);
    } catch {
      this.detailError.set(this.text('messages.fetchError'));
      this.notices.failure('envelopes.messages.fetchError', 'hr-workforce');
    } finally {
      this.detailLoading.set(false);
    }
  }

  closeDetails(): void {
    this.detailsOpen.set(false);
    this.selectedDetail.set(null);
    this.detailError.set('');
  }
}
