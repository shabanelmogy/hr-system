import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject, switchMap, EMPTY, catchError, tap } from 'rxjs';
import { createScopedRead, downloadBlob } from '../../../shared/data/public-api';
import type {
  CollectionPageRequest,
  CollectionSearchChange,
  CollectionSource,
} from '../../../shared/ui/public-api';
import { AuthSession } from '../../auth/session.public-api';
import { MessageLogService } from '../services/message-log-service';
import {
  messageLogsAllowed,
  type MessageCriteria,
  type MessageLog,
  type MessageStatus,
  type MessageTemplate,
} from '../types/message-log';

interface Filters {
  from: string;
  to: string;
  status: MessageStatus | '';
  template: MessageTemplate | '';
  recipient: string;
}
const emptyFilters: Filters = { from: '', to: '', status: '', template: '', recipient: '' };

@Injectable()
export class MessageLogWorkspace {
  readonly actor = inject(AuthSession).readIdentity;
  private readonly api = inject(MessageLogService);
  private readonly searches = new Subject<string>();
  private readonly exports = new Subject<void>();
  readonly pageSizes: readonly number[] = [10, 25, 50, 100];
  readonly filters = linkedSignal({ source: this.actor, computation: () => emptyFilters });
  readonly search = linkedSignal({ source: this.actor, computation: () => '' });
  readonly appliedSearch = linkedSignal({ source: this.actor, computation: () => '' });
  readonly page = linkedSignal({
    source: this.actor,
    computation: () => ({ pageIndex: 0, pageSize: 25 }),
  });
  readonly invalidRange = computed(() => {
    const { from, to } = this.filters();
    return !!from && !!to && from > to;
  });
  readonly criteria = computed<MessageCriteria>(() => {
    const { from, to, status, template, recipient } = this.filters();
    const { pageIndex, pageSize } = this.page();
    const search = this.appliedSearch();
    return {
      ...(from ? { fromUtc: from + 'T00:00:00.000Z' } : {}),
      ...(to ? { toUtc: to + 'T23:59:59.999Z' } : {}),
      ...(status ? { status } : {}),
      ...(template ? { templateId: template } : {}),
      ...(recipient.trim() ? { recipient: recipient.trim() } : {}),
      ...(search ? { search } : {}),
      page: pageIndex + 1,
      pageSize,
    };
  });
  private readonly scope = computed(() => {
    const actor = this.actor();
    return actor && !this.invalidRange() ? { actor, criteria: this.criteria() } : null;
  });
  readonly read = createScopedRead(
    this.scope,
    ({ actor }) => messageLogsAllowed(actor),
    ({ criteria }) => this.api.list(criteria),
  );
  readonly source = computed<CollectionSource<MessageLog>>(() => {
    const actor = this.actor();
    const criteria = this.criteria();
    const query = {
      scopeKey: JSON.stringify([actor?.userId, actor?.tenantId, actor?.companyId]),
      criteriaKey: JSON.stringify([this.filters(), this.appliedSearch()]),
      pageIndex: criteria.page - 1,
      pageSize: criteria.pageSize,
    };
    const state = this.read.state();
    if (this.invalidRange())
      return { query, kind: 'ready', result: { query, rows: [], total: 0, hasNextPage: false } };
    return state.kind === 'ready'
      ? {
          query,
          kind: 'ready',
          result: {
            query,
            rows: state.data.items,
            total: state.data.totalCount,
            hasNextPage: criteria.page * criteria.pageSize < state.data.totalCount,
          },
        }
      : { query, kind: state.kind };
  });
  readonly selected = linkedSignal<ReturnType<typeof this.actor>, MessageLog | null>({
    source: this.actor,
    computation: () => null,
  });
  private readonly detailScope = computed(() => {
    const actor = this.actor();
    const row = this.selected();
    return actor && row ? { actor, id: row.id } : null;
  });
  readonly detail = createScopedRead(
    this.detailScope,
    ({ actor }) => messageLogsAllowed(actor),
    ({ id }) => this.api.detail(id),
  );
  readonly canExport = computed(() => messageLogsAllowed(this.actor(), 'Export'));
  readonly exportState = linkedSignal<ReturnType<typeof this.actor>, 'idle' | 'pending' | 'error'>({
    source: this.actor,
    computation: () => 'idle',
  });

  constructor() {
    this.searches.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((search) => {
      if (search !== this.search().trim() || search === this.appliedSearch()) return;
      this.appliedSearch.set(search);
      this.firstPage();
    });
    this.exports
      .pipe(
        switchMap(() => {
          const actor = this.actor();
          if (!this.canExport() || this.invalidRange() || this.exportState() === 'pending')
            return EMPTY;
          this.exportState.set('pending');
          return this.api.export(this.criteria()).pipe(
            tap((blob) => {
              if (this.actor() !== actor) return;
              downloadBlob(blob, 'message-logs.xlsx');
              this.exportState.set('idle');
            }),
            catchError(() => {
              if (this.actor() === actor) this.exportState.set('error');
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  patch(patch: Partial<Filters>): void {
    this.filters.update((current) => ({ ...current, ...patch }));
    this.firstPage();
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.search.set(change.value.slice(0, 200));
      this.searches.next(this.search().trim());
    }
  }

  changePage({ pageIndex, pageSize }: CollectionPageRequest): void {
    if (
      !this.pageSizes.includes(pageSize) ||
      !Number.isSafeInteger(pageIndex) ||
      pageIndex < 0 ||
      pageIndex >= 1000000
    )
      return;
    this.page.set({ pageIndex: pageSize === this.page().pageSize ? pageIndex : 0, pageSize });
  }

  open(row: MessageLog): void {
    if (messageLogsAllowed(this.actor()) && this.source().result?.rows.includes(row))
      this.selected.set(row);
  }

  export(): void {
    if (this.exportState() !== 'pending') this.exports.next();
  }

  reset(): void {
    this.filters.set(emptyFilters);
    this.search.set('');
    this.appliedSearch.set('');
    this.firstPage();
  }

  private firstPage(): void {
    this.page.update((page) => (page.pageIndex === 0 ? page : { ...page, pageIndex: 0 }));
  }
}
