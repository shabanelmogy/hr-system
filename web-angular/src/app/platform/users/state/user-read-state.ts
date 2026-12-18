import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject, tap } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { createScopedRead } from '../../../shared/data/public-api';
import type {
  CollectionPageRequest,
  CollectionSearchChange,
  CollectionSort,
  CollectionSource,
} from '../../../shared/ui/public-api';
import { UserService } from '../services/user-service';
import {
  defaultUserQuery,
  userQuerySchema,
  userSortColumns,
  usersReadAllowed,
  type UserQuery,
  type UserRecord,
} from '../types/user';

interface PageSpec {
  readonly actor: Session;
  readonly query: UserQuery;
}

/** One authoritative server page of company users; editor and commands have separate owners. */
@Injectable()
export class UserReadState {
  private readonly auth = inject(AuthSession);
  private readonly service = inject(UserService);
  private readonly criteria = signal<UserQuery>(defaultUserQuery);
  private readonly search = signal('');
  private readonly searchEvents = new Subject<string>();
  private readonly denied = signal<Session | null>(null);
  private readonly actorKeys = new WeakMap<Session, number>();
  private actorSequence = 0;
  readonly query = this.criteria.asReadonly();
  private readonly clearedSortField = signal<string | null>(null);
  readonly sortField = computed(() => this.clearedSortField() ?? this.query().columnName);
  readonly sort = computed<CollectionSort | null>(() =>
    this.clearedSortField() !== null
      ? null
      : {
          field: this.query().columnName,
          direction: this.query().sortDirection === 'DESC' ? 'desc' : 'asc',
        },
  );

  readonly searchDraft = this.search.asReadonly();
  readonly canRead = computed(() => {
    const actor = this.auth.readIdentity();
    return usersReadAllowed(actor) && actor !== this.denied();
  });
  private readonly spec = computed<PageSpec | null>(() => {
    const actor = this.auth.readIdentity();
    return actor && this.canRead() ? { actor, query: this.criteria() } : null;
  });
  private readonly read = createScopedRead(
    this.spec,
    (spec) => usersReadAllowed(spec.actor),
    (spec) =>
      this.service.page(spec.query).pipe(
        tap({
          error: (error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 403 && this.spec() === spec)
              this.denied.set(spec.actor);
          },
        }),
      ),
  );
  readonly view = computed(() =>
    !this.auth.readIdentity()
      ? { kind: 'loading' as const }
      : this.canRead()
        ? this.read.state()
        : { kind: 'forbidden' as const },
  );
  readonly source = computed<CollectionSource<UserRecord>>(() => {
    const actor = this.auth.readIdentity();
    if (actor && !this.actorKeys.has(actor)) this.actorKeys.set(actor, ++this.actorSequence);
    const criteria = this.criteria();
    const query = {
      scopeKey: actor ? 'users:' + this.actorKeys.get(actor) : 'users:anonymous',
      criteriaKey: JSON.stringify(criteria),
      pageIndex: criteria.pageNumber - 1,
      pageSize: criteria.pageSize,
    };
    const view = this.view();
    return view.kind === 'ready'
      ? {
          query,
          kind: 'ready',
          result: {
            query,
            rows: view.data.items,
            total: view.data.metaData.totalCount,
            hasNextPage: view.data.metaData.hasNext,
          },
        }
      : { query, kind: view.kind };
  });
  readonly pending = this.read.pending;
  readonly total = computed(() => this.source().result?.total ?? 0);
  private readonly requestedRefresh = signal<PageSpec | null>(null);

  constructor() {
    this.searchEvents
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((searchValue) => this.patch({ searchValue: searchValue.trim(), pageNumber: 1 }));
    effect(() => {
      const view = this.view();
      if (view.kind !== 'ready') return;
      const last = Math.max(1, view.data.metaData.totalPages);
      if (this.criteria().pageNumber > last) this.patch({ pageNumber: last });
    });
    effect(() => {
      const requested = this.requestedRefresh();
      if (!requested) return;
      if (requested !== this.spec()) {
        this.requestedRefresh.set(null);
        return;
      }
      const view = this.read.state();
      if (!this.read.pending() && (view.kind === 'ready' || view.kind === 'error')) {
        this.requestedRefresh.set(null);
        untracked(() => this.read.refreshInBackground());
      }
    });
  }

  private patch(change: Partial<UserQuery>): boolean {
    if (!this.canRead()) return false;
    const parsed = userQuerySchema.safeParse({ ...this.criteria(), ...change });
    if (!parsed.success) return false;
    if (JSON.stringify(parsed.data) !== JSON.stringify(this.criteria()))
      this.criteria.set(parsed.data);
    return true;
  }
  changePage(page: CollectionPageRequest): void {
    this.patch({ pageNumber: page.pageIndex + 1, pageSize: page.pageSize });
  }
  changeSort(sort: CollectionSort | null): void {
    const previousField = this.sortField();
    const sorting = sort ?? {
      field: defaultUserQuery.columnName,
      direction: defaultUserQuery.sortDirection === 'DESC' ? 'desc' : 'asc',
    };
    if (!userSortColumns.some((column) => column === sorting.field)) return;
    if (
      this.patch({
        columnName: sorting.field as UserQuery['columnName'],
        sortDirection: sorting.direction === 'desc' ? 'DESC' : 'ASC',
        pageNumber: 1,
      })
    )
      this.clearedSortField.set(sort === null ? previousField : null);
  }
  changeSearch(change: CollectionSearchChange): void {
    if (!this.canRead() || !('value' in change) || change.value.length > 256) return;
    this.search.set(change.value);
    this.searchEvents.next(change.value);
  }
  changeIncludeArchived(includeArchived: boolean): void {
    this.patch({ includeArchived, pageNumber: 1 });
  }
  reset(): void {
    if (!this.canRead()) return;
    this.searchEvents.next('');
    this.search.set('');
    this.criteria.set(defaultUserQuery);
    this.clearedSortField.set(null);
  }
  refresh(): void {
    const spec = this.spec();
    if (spec) this.requestedRefresh.set(spec);
  }
}
