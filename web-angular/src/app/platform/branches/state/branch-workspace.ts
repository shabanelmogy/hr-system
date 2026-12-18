import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import {
  form,
  metadata,
  MAX_LENGTH,
  REQUIRED,
  validate,
  type FieldTree,
} from '@angular/forms/signals';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { CommandFailure, createScopedRead, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import {
  isDateOnly,
  mapServerFieldErrors,
  type CloseConsent,
  type CollectionSource,
} from '../../../shared/ui/public-api';
import { branchesAllowed, branchGrants } from '../policy.public-api';
import { BranchService } from '../services/branch-service';
import {
  emptyBranchDraft,
  initialBranchQuery,
  type Branch,
  type BranchDraft,
  type BranchQuery,
} from '../types/branch';

type Intent = 'create' | 'edit' | 'view' | 'archive' | 'restore';
type Entry = { action: Intent; id: number | null; token: string };
const limits = {
  code: 50,
  nameEn: 200,
  nameAr: 200,
  timeZoneId: 128,
  email: 254,
  phone: 50,
} as const;

@Injectable()
export class BranchWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(BranchService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly lifetime = new AbortController();
  private sequence = 0;
  readonly criteria = linkedSignal<Session | null, BranchQuery>({
    source: this.actor,
    computation: () => initialBranchQuery,
  });
  private readonly spec = computed(() => {
    const actor = this.actor();
    return actor ? { actor, query: this.criteria() } : null;
  });
  readonly read = createScopedRead(
    this.spec,
    ({ actor }) => branchesAllowed(actor),
    ({ query }) => this.service.page(query),
  );
  readonly source = computed<CollectionSource<Branch>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: 'branches:' + (this.actor()?.companyId ?? ''),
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
            hasNextPage: state.data.metaData.hasNext,
          },
        }
      : { query, kind: state.kind };
  });
  readonly entry = linkedSignal<Session | null, Entry | null>({
    source: this.actor,
    computation: () => null,
  });
  private readonly detailSpec = computed(() => {
    const actor = this.actor();
    const entry = this.entry();
    return actor && entry && entry.id !== null ? { actor, id: entry.id } : null;
  });
  readonly detail = createScopedRead(
    this.detailSpec,
    ({ actor }) => branchesAllowed(actor),
    ({ id }) => this.service.detail(id),
  );
  readonly row = computed(() => {
    const detail = this.detail.state();
    return detail.kind === 'ready' ? detail.data : null;
  });
  readonly editorOpen = computed(() => {
    const action = this.entry()?.action;
    return action === 'create' || action === 'edit' || action === 'view';
  });
  readonly commandPending = signal(false);
  readonly uncertain = signal(false);
  readonly error = signal('');
  readonly form: FieldTree<BranchDraft> = form(
    signal({ ...emptyBranchDraft }),
    (path) => {
      const fields = ['code', 'nameEn', 'nameAr', 'timeZoneId', 'email', 'phone'] as const;
      for (const key of fields) {
        const required = key === 'code' || key === 'nameEn' || key === 'nameAr';
        metadata(path[key], REQUIRED, () => required);
        metadata(path[key], MAX_LENGTH, () => limits[key]);
        validate(path[key], ({ value }) => {
          const text = value().trim();
          if (!text) return required ? { kind: 'required' } : undefined;
          if (text.length > limits[key]) return { kind: 'maxLength' + limits[key] };
          if (key === 'code' && !/^[A-Za-z0-9._-]+$/.test(text)) return { kind: 'branchCode' };
          if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { kind: 'email' };
          return undefined;
        });
      }
      validate(path.openedOn, ({ value }) =>
        !value() || isDateOnly(value()) ? undefined : { kind: 'date' },
      );
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.commandPending() || this.form().submitting());
  readonly revision = linkedSignal<BranchDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.entry()?.action !== 'view' && this.form().dirty(),
  );

  constructor() {
    effect(() => {
      const row = this.row();
      if (row)
        untracked(() =>
          this.form().reset({
            code: row.code,
            nameEn: row.nameEn,
            nameAr: row.nameAr,
            timeZoneId: row.timeZoneId ?? 'UTC',
            openedOn: row.openedOn ?? '',
            email: row.email ?? '',
            phone: row.phone ?? '',
            isHeadquarters: row.isHeadquarters,
          }),
        );
    });
    effect(() => {
      const result = this.read.state();
      if (result.kind !== 'ready') return;
      const last = Math.max(1, result.data.metaData.totalPages);
      if (this.criteria().pageNumber > last) this.patch({ pageNumber: last });
    });
    const unregister = this.drafts.register({
      read: () => ({
        identity: this.entry()?.token ?? '',
        revision: this.revision(),
        active: !!this.entry(),
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => this.reset(),
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  patch(query: Partial<BranchQuery>): void {
    this.criteria.update((current) => {
      const next = { ...current, ...query };
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }

  allowed(action: Intent, row?: Branch | null): boolean {
    const actor = this.actor();
    if (!actor || !branchesAllowed(actor)) return false;
    if (action === 'view') return true;
    if (actor.tenantReadOnly || !actor.permissions.includes(branchGrants[action])) return false;
    return (
      action === 'create' || (!!row && (action === 'restore' ? row.isDeleted : !row.isDeleted))
    );
  }

  open(action: Intent, id: number | null = null): void {
    if (this.entry() || this.pending() || this.drafts.busy() || this.source().kind !== 'ready')
      return;
    const row = this.source().result?.rows.find((item) => item.id === id);
    if (!this.allowed(action, row) || (action !== 'create' && !row)) return;
    this.reset();
    this.entry.set({ action, id, token: 'branch:' + ++this.sequence });
  }

  close(consent?: CloseConsent): void {
    if (
      this.pending() ||
      (this.editorOpen() &&
        (!consent ||
          consent.identity !== this.entry()?.token ||
          consent.revision !== this.revision()))
    )
      return;
    if (this.uncertain()) this.read.refreshInBackground();
    this.reset();
  }

  async lifecycle(): Promise<void> {
    const entry = this.entry();
    const row = this.row();
    if (
      !entry ||
      !row ||
      this.pending() ||
      this.uncertain() ||
      (entry.action !== 'archive' && entry.action !== 'restore') ||
      !this.allowed(entry.action, row)
    )
      return;
    this.commandPending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service.lifecycle(row).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.entry() === entry)
        this.complete(entry.action === 'archive' ? 'archived' : 'restored');
    } catch (error: unknown) {
      if (this.entry() === entry) this.fail(error);
    } finally {
      this.commandPending.set(false);
    }
  }

  private async save() {
    const entry = this.entry();
    const row = this.row();
    if (
      !entry ||
      this.uncertain() ||
      (entry.action !== 'edit' && entry.action !== 'create') ||
      !this.allowed(entry.action, row)
    )
      return;
    const draft = this.form().value();
    this.error.set('');
    try {
      await firstValueFrom(
        this.service.save(draft, row).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.entry() === entry) this.complete(row ? 'updated' : 'created');
      return;
    } catch (error: unknown) {
      if (this.entry() !== entry) return;
      return mapServerFieldErrors(this.form, this.fail(error).fieldErrors, draft);
    }
  }

  private fail(error: unknown): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.uncertain.set(failure.outcome === 'uncertain');
    this.error.set(
      failure.codes.includes('Branches.HeadquartersExists') ||
        failure.codes.includes('OrganizationalStructure.HeadquartersExists')
        ? 'headquartersExists'
        : 'saveError',
    );
    return failure;
  }

  private complete(key: string): void {
    this.reset();
    this.notices.success('organizationalStructure.' + key, 'hr-org-structure');
    this.read.refreshInBackground();
  }

  private reset(): void {
    this.entry.set(null);
    this.error.set('');
    this.uncertain.set(false);
    this.form().reset({ ...emptyBranchDraft });
  }
}
