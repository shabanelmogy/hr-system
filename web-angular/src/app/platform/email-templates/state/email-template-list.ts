import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { debounceTime, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { createScopedRead } from '../../../shared/data/public-api';
import type {
  CollectionPageRequest,
  CollectionSearchChange,
  CollectionSource,
} from '../../../shared/ui/public-api';
import { AuthSession } from '../../auth/session.public-api';
import { LocalizationRuntime } from '../../localization/public-api';
import { EmailTemplateService } from '../services/email-template-service';
import {
  emailLanguage,
  emailStatus,
  emailTemplateAllowed,
  type EmailCriteria,
  type EmailTemplate,
} from '../types/email-template';

@Injectable()
export class EmailTemplateList {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly locale = inject(LocalizationRuntime);
  private readonly api = inject(EmailTemplateService);
  private readonly searches = new Subject<string>();
  readonly pageSizes: readonly number[] = [10, 25, 50];
  readonly search = linkedSignal({ source: this.actor, computation: () => '' });
  readonly criteria = linkedSignal<ReturnType<typeof this.actor>, EmailCriteria>({
    source: this.actor,
    computation: () => ({
      language: this.locale.language() === 'ar' ? 'ar' : 'en',
      status: 'all',
      search: '',
      page: 1,
      pageSize: 10,
    }),
  });
  private readonly scope = computed(() => {
    const actor = this.actor();
    return emailTemplateAllowed(actor) && actor ? { actor, criteria: this.criteria() } : null;
  });
  readonly read = createScopedRead(
    this.scope,
    () => true,
    ({ criteria }) => this.api.list(criteria),
  );
  readonly rows = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready' ? state.data.items : [];
  });
  readonly source = computed<CollectionSource<EmailTemplate>>(() => {
    const criteria = this.criteria();
    const actor = this.scope()?.actor;
    const query = {
      scopeKey: JSON.stringify([actor?.userId, actor?.tenantId, actor?.companyId]),
      criteriaKey: JSON.stringify([criteria.language, criteria.status, criteria.search]),
      pageIndex: criteria.page - 1,
      pageSize: criteria.pageSize,
    };
    const state = this.read.state();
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
  constructor() {
    this.searches.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((search) => {
      if (search === this.search().trim() && search !== this.criteria().search)
        this.criteria.update((query) => ({ ...query, search, page: 1 }));
    });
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
      pageIndex >= 100000
    )
      return;
    this.criteria.update((query) => ({
      ...query,
      pageSize,
      page: query.pageSize === pageSize ? pageIndex + 1 : 1,
    }));
  }
  changeLanguage(value: unknown): void {
    const language = emailLanguage.safeParse(value);
    if (language.success)
      this.criteria.update((query) => ({ ...query, language: language.data, page: 1 }));
  }
  changeStatus(value: unknown): void {
    const status = emailStatus.safeParse(value);
    if (status.success)
      this.criteria.update((query) => ({ ...query, status: status.data, page: 1 }));
  }
}
