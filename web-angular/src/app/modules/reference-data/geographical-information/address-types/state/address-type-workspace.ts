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
import { auditTime, filter, firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AuthSession, type Session } from '../../../../../platform/auth/session.public-api';
import { RealtimeEvents } from '../../../../../platform/realtime/public-api';
import {
  CommandFailure,
  createScopedRead,
  UnsavedChanges,
} from '../../../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import {
  mapServerFieldErrors,
  type CloseConsent,
  type CollectionSource,
} from '../../../../../shared/ui/public-api';
import { addressTypesAllowed, addressTypeGrants } from '../policy.public-api';
import { AddressTypeService } from '../services/address-type-service';
import {
  addressTypeFields,
  addressTypeNameError,
  emptyAddressTypeDraft,
  initialAddressTypeQuery,
  type AddressType,
  type AddressTypeDraft,
  type AddressTypeQuery,
  type AddressTypeListItem,
} from '../types/address-type';

type Intent = 'create' | 'edit' | 'view' | 'archive' | 'restore';
type Entry = {
  action: Intent | 'bulkArchive';
  id: number | null;
  token: string;
  ids?: readonly number[];
};
@Injectable()
export class AddressTypeWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(AddressTypeService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly realtime = inject(RealtimeEvents);
  private readonly lifetime = new AbortController();
  private sequence = 0;
  readonly criteria = linkedSignal<Session | null, AddressTypeQuery>({
    source: this.actor,
    computation: () => initialAddressTypeQuery,
  });
  private readonly spec = computed(() => {
    const actor = this.actor();
    return actor ? { actor, query: this.criteria() } : null;
  });
  readonly read = createScopedRead(
    this.spec,
    ({ actor }) => addressTypesAllowed(actor),
    ({ query }) => this.service.page(query),
  );
  readonly source = computed<CollectionSource<AddressTypeListItem>>(() => {
    const { pageNumber, pageSize, ...criteria } = this.criteria();
    const query = {
      scopeKey: 'address-types:' + (this.actor()?.companyId ?? ''),
      criteriaKey: JSON.stringify(criteria),
      pageIndex: pageNumber - 1,
      pageSize,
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
  readonly selected = linkedSignal(() => {
    this.criteria();
    this.actor();
    return [] as readonly number[];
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
    ({ actor }) => addressTypesAllowed(actor),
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
  readonly form: FieldTree<AddressTypeDraft> = form(
    signal({ ...emptyAddressTypeDraft }),
    (path) => {
      for (const key of addressTypeFields) {
        metadata(path[key], REQUIRED, () => true);
        metadata(path[key], MAX_LENGTH, () => 100);
        validate(path[key], ({ value }) => {
          const kind = addressTypeNameError(value());
          return kind ? { kind } : undefined;
        });
      }
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.commandPending() || this.form().submitting());
  readonly revision = linkedSignal<AddressTypeDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.entry()?.action !== 'view' && this.form().dirty(),
  );

  constructor() {
    effect((onCleanup) => {
      const actor = this.actor();
      if (!actor || !addressTypesAllowed(actor)) return;
      const current = () => actor === this.actor();
      const subscription = untracked(() =>
        this.realtime
          .watch(current)
          .pipe(
            filter(
              (event) =>
                event.kind === 'reconcile' ||
                (event.kind === 'change' && event.change.resource === 'address-types'),
            ),
            auditTime(250),
          )
          .subscribe(() => {
            if (current()) this.read.refreshInBackground();
          }),
      );
      onCleanup(() => subscription.unsubscribe());
    });
    effect(() => {
      const row = this.row();
      if (row)
        untracked(() =>
          this.form().reset({
            nameEn: row.nameEn,
            nameAr: row.nameAr,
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

  patch(query: Partial<AddressTypeQuery>): void {
    this.criteria.update((current) => {
      const next = { ...current, ...query };
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }

  canWrite(action: Exclude<Intent, 'view'>): boolean {
    const actor = this.actor();
    return (
      !!actor &&
      addressTypesAllowed(actor) &&
      !actor.tenantReadOnly &&
      actor.permissions.includes(addressTypeGrants[action])
    );
  }

  allowed(action: Intent, row?: AddressType | null): boolean {
    const actor = this.actor();
    if (!actor || !addressTypesAllowed(actor)) return false;
    if (action === 'view') return true;
    if (!this.canWrite(action)) return false;
    return (
      action === 'create' || (!!row && (action === 'restore' ? row.isDeleted : !row.isDeleted))
    );
  }

  select(ids: readonly (string | number)[]): void {
    const rows = this.source().result?.rows ?? [];
    this.selected.set(
      rows
        .filter((row) => ids.includes(row.id) && this.allowed('archive', row))
        .map((row) => row.id),
    );
  }

  openBulk(): void {
    if (this.entry() || this.pending() || this.drafts.busy() || this.source().kind !== 'ready')
      return;
    this.select(this.selected());
    const ids = this.selected();
    if (!ids.length || !this.canWrite('archive')) return;
    this.reset();
    this.entry.set({
      action: 'bulkArchive',
      id: null,
      ids,
      token: 'address-type:' + ++this.sequence,
    });
  }

  open(action: Intent, id: number | null = null): void {
    if (this.entry() || this.pending() || this.drafts.busy() || this.source().kind !== 'ready')
      return;
    const row = this.source().result?.rows.find((item) => item.id === id);
    if (!this.allowed(action, row) || (action !== 'create' && !row)) return;
    this.reset();
    this.entry.set({ action, id, token: 'address-type:' + ++this.sequence });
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
    if (!entry || this.pending() || this.uncertain()) return;
    const { action, ids } = entry;
    const command =
      action === 'bulkArchive' && ids?.length && this.canWrite('archive')
        ? this.service.bulkArchive(ids)
        : row && (action === 'archive' || action === 'restore') && this.allowed(action, row)
          ? this.service.lifecycle(row)
          : null;
    if (!command) return;
    this.commandPending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(command.pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))));
      if (this.entry() === entry) {
        this.selected.set([]);
        if (action === 'restore' && row) {
          this.notices.success('AddressTypeRestoredNotificationMessage', 'core', {
            NameEn: row.nameEn,
            NameAr: row.nameAr,
          });
          this.reset();
          this.read.refreshInBackground();
        } else {
          this.complete('addressTypes.deleted');
        }
      }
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
      if (this.entry() === entry)
        this.complete(row ? 'addressTypes.updated' : 'addressTypes.created');
      return;
    } catch (error: unknown) {
      if (this.entry() !== entry) return;
      return mapServerFieldErrors(this.form, this.fail(error).fieldErrors, draft);
    }
  }

  private fail(error: unknown): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.uncertain.set(failure.outcome === 'uncertain');
    const action = this.entry()?.action;
    this.error.set(
      failure.outcome === 'uncertain'
        ? 'imports.submissionUncertain'
        : action === 'create'
          ? 'addressTypes.createError'
          : action === 'edit'
            ? 'addressTypes.updateError'
            : 'addressTypes.deleteError',
    );
    return failure;
  }

  private complete(key: string): void {
    this.reset();
    this.notices.success(key, key.startsWith('addressTypes.') ? 'reference-address-types' : 'core');
    this.read.refreshInBackground();
  }

  private reset(): void {
    this.entry.set(null);
    this.error.set('');
    this.uncertain.set(false);
    this.form().reset({ ...emptyAddressTypeDraft });
  }
}
