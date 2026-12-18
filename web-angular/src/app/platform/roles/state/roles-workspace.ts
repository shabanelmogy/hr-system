import { computed, DestroyRef, inject, Injectable, linkedSignal, signal } from '@angular/core';
import {
  form,
  metadata,
  MAX_LENGTH,
  REQUIRED,
  validate,
  type FieldTree,
} from '@angular/forms/signals';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { CommandFailure, createScopedRead, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import { mapServerFieldErrors, type CloseConsent } from '../../../shared/ui/public-api';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { RoleService } from '../services/role-service';
import { hasCompanyGrant, roleGrants, rolesAllowed, type Role } from '../types/role';

type RoleEditor = { action: 'create' } | { action: 'edit' | 'view' | 'toggle'; row: Role };
type Entry = RoleEditor & { actor: Session; id: string };

@Injectable()
export class RolesWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(RoleService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly lifetime = new AbortController();
  private sequence = 0;
  private readonly entry = linkedSignal<Session | null, Entry | null>({
    source: this.actor,
    computation: () => null,
  });
  readonly read = createScopedRead(this.actor, rolesAllowed, () => this.service.list());
  readonly rows = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready' ? state.data : [];
  });
  readonly active = this.entry.asReadonly();
  readonly identity = computed(() => this.active()?.id ?? '');
  readonly editorOpen = computed(() => !!this.active() && this.active()?.action !== 'toggle');
  readonly commandPending = signal(false);
  readonly uncertain = signal(false);
  readonly feedback = signal('');
  readonly form: FieldTree<{ name: string }> = form(
    signal({ name: '' }),
    (path) => {
      metadata(path.name, REQUIRED, () => true);
      metadata(path.name, MAX_LENGTH, () => 50);
      validate(path.name, ({ value }) => {
        const length = value().trim().length;
        return length === 0
          ? { kind: 'required' }
          : length < 3
            ? { kind: 'minLength' }
            : length > 50
              ? { kind: 'maxLength' }
              : undefined;
      });
    },
    { submission: { action: () => this.persist(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.commandPending() || this.form().submitting());
  readonly revision = linkedSignal<{ name: string }, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.active()?.action !== 'view' && this.form().dirty(),
  );

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        identity: this.identity(),
        revision: this.revision(),
        active: !!this.active(),
        pending: this.pending(),
        unsaved: this.unsaved(),
      }),
      invalidate: () => this.clear(),
    });
    inject(DestroyRef).onDestroy(() => {
      this.lifetime.abort();
      unregister();
    });
  }

  allowed(action: RoleEditor['action'], row?: Role): boolean {
    const actor = this.actor();
    if (!rolesAllowed(actor)) return false;
    if (action === 'view') return true;
    if (action === 'create') return hasCompanyGrant(actor, roleGrants.create, true);
    return (
      !!row &&
      !row.isSystem &&
      (action === 'toggle'
        ? hasCompanyGrant(actor, roleGrants.status, true)
        : !row.isDeleted && hasCompanyGrant(actor, roleGrants.edit, true))
    );
  }

  open(action: RoleEditor['action'], id?: string): void {
    const actor = this.actor();
    if (
      !actor ||
      this.active() ||
      this.pending() ||
      this.drafts.busy() ||
      this.read.state().kind !== 'ready'
    )
      return;
    const row = this.rows().find((candidate) => candidate.id === id);
    if (!this.allowed(action, row) || (action !== 'create' && !row)) return;
    this.clear();
    const entry = { actor, id: 'role:' + ++this.sequence };
    if (action === 'create') this.entry.set({ ...entry, action });
    else if (row) this.entry.set({ ...entry, action, row });
    this.form().reset({ name: row?.name ?? '' });
  }

  close(consent?: CloseConsent): void {
    if (
      this.pending() ||
      (this.editorOpen() &&
        (consent?.identity !== this.identity() || consent.revision !== this.revision()))
    )
      return;
    if (this.uncertain()) this.read.refreshInBackground();
    this.clear();
  }

  async toggle(): Promise<void> {
    const entry = this.active();
    if (
      entry?.action !== 'toggle' ||
      !this.allowed('toggle', entry.row) ||
      this.pending() ||
      this.uncertain()
    )
      return;
    this.commandPending.set(true);
    try {
      await firstValueFrom(
        this.service.toggle(entry.row.id).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.active() === entry)
        this.complete(entry.row.isDeleted ? 'actions.restore' : 'actions.archive', 'core');
    } catch (error: unknown) {
      if (this.active() === entry) this.fail(error);
    } finally {
      this.commandPending.set(false);
    }
  }

  private async persist() {
    const entry = this.active();
    if (!entry || entry.action === 'view' || entry.action === 'toggle' || this.uncertain()) return;
    const row = entry.action === 'edit' ? entry.row : undefined;
    if (!this.allowed(entry.action, row)) return;
    const draft = this.form().value();
    try {
      await firstValueFrom(
        this.service
          .save(draft.name.trim(), row?.id ?? null)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.active() === entry)
        this.complete(row ? 'roles.updated' : 'roles.created', 'platform-auth');
      return;
    } catch (error: unknown) {
      if (this.active() !== entry) return;
      return mapServerFieldErrors(this.form, this.fail(error).fieldErrors, draft);
    }
  }

  private fail(error: unknown): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.uncertain.set(failure.outcome === 'uncertain');
    this.feedback.set(this.uncertain() ? 'accountProfile.uncertain' : 'common.error');
    return failure;
  }

  private complete(key: string, scope: string): void {
    this.clear();
    this.notices.success(key, scope);
    this.read.refreshInBackground();
  }

  private clear(): void {
    this.entry.set(null);
    this.feedback.set('');
    this.uncertain.set(false);
    this.form().reset({ name: '' });
  }
}
