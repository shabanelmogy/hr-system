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
import { form, type FieldTree } from '@angular/forms/signals';
import { firstValueFrom, Subject, takeUntil } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import {
  applyUserIdentityValidation,
  emptyUserIdentityDraft,
  repairDefaultCompany,
  UserChoices,
  userFormMessage,
  userIdentityPayload,
  type UserIdentityDraft,
} from '../../users/assignment.public-api';
import { CommandFailure, createScopedRead, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import { mapServerFieldErrors, type CloseConsent } from '../../../shared/ui/public-api';
import { InvitationService } from '../services/invitation-service';
import {
  actionableInvitation,
  invitationGrant,
  invitationPermissions,
  invitationsReadAllowed,
  type Invitation,
  type InvitationCommand,
} from '../types/invitation';

type Intent = { action: 'create' } | { action: InvitationCommand; row: Invitation };
type Entry = Intent & { actor: Session; id: string };

@Injectable()
export class InvitationWorkspace {
  private readonly auth = inject(AuthSession);
  private readonly service = inject(InvitationService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly destroy = inject(DestroyRef);
  private readonly entry = signal<Entry | null>(null);
  private readonly cancelled = new Subject<void>();
  private sequence = 0;
  readonly choices = inject(UserChoices);
  readonly read = createScopedRead(this.auth.readIdentity, invitationsReadAllowed, () =>
    this.service.list(),
  );
  readonly rows = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready' ? state.data.filter(actionableInvitation) : [];
  });
  readonly active = computed(() => {
    const entry = this.entry();
    return entry?.actor === this.auth.readIdentity() ? entry : null;
  });
  readonly identity = computed(() => this.active()?.id ?? '');
  readonly createOpen = computed(() => this.active()?.action === 'create');
  readonly confirmation = computed(() => {
    const entry = this.active();
    return entry && entry.action !== 'create' ? entry : null;
  });
  readonly commandPending = signal(false);
  readonly uncertain = signal(false);
  readonly errorKey = signal('');
  readonly serverMessage = signal('');
  readonly form: FieldTree<UserIdentityDraft> = form(
    signal({ ...emptyUserIdentityDraft }),
    (path) =>
      applyUserIdentityValidation(
        path,
        {
          roles: this.choices.roleNames,
          companies: this.choices.companyIds,
        },
        { email: Infinity, roles: Infinity },
      ),
    { submission: { action: () => this.create(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.commandPending() || this.form().submitting());
  readonly unsaved = computed(() => this.createOpen() && this.form().dirty());
  readonly revision = linkedSignal<UserIdentityDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly canCreate = computed(() =>
    invitationGrant(
      this.auth.readIdentity(),
      invitationPermissions.create,
      'Users:View',
      'Roles:View',
    ),
  );

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        active: this.active() !== null,
        identity: this.identity(),
        revision: this.revision(),
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => this.reset(),
    });
    effect(() => {
      const actor = this.auth.readIdentity();
      untracked(() => {
        if (this.entry() && actor !== this.entry()?.actor) this.reset();
      });
    });
    this.destroy.onDestroy(() => {
      unregister();
      this.reset();
      this.cancelled.complete();
    });
  }

  allowed(action: InvitationCommand): boolean {
    return invitationGrant(this.auth.readIdentity(), invitationPermissions[action]);
  }

  openCreate(): void {
    if (!this.canCreate() || !this.begin({ action: 'create' })) return;
    this.choices.load();
  }

  openCommand(action: string, id: string): void {
    if ((action !== 'resend' && action !== 'revoke') || !this.allowed(action)) return;
    const row = this.rows().find((candidate) => candidate.id === id);
    if (row) this.begin({ action, row });
  }

  companiesChanged(): void {
    const field = this.form.defaultCompanyId();
    const next = repairDefaultCompany(this.form.companyIds().value(), field.value());
    if (next !== field.value()) field.value.set(next);
  }

  close(consent?: CloseConsent): void {
    if (this.pending()) return;
    if (
      this.createOpen() &&
      (consent?.identity !== this.identity() || consent.revision !== this.revision())
    )
      return;
    if (this.uncertain()) this.read.refreshInBackground();
    this.reset();
  }

  async confirm(): Promise<void> {
    const entry = this.confirmation();
    if (!entry || this.pending() || this.uncertain() || !this.allowed(entry.action)) return;
    this.commandPending.set(true);
    this.errorKey.set('');
    this.serverMessage.set('');
    try {
      await firstValueFrom(
        this.service.command(entry.action, entry.row.id).pipe(takeUntil(this.cancelled)),
      );
      if (this.active() === entry)
        this.success(entry.action === 'resend' ? 'invitationResent' : 'invitationRevoked');
    } catch (error: unknown) {
      if (this.active() === entry) this.fail(error);
    } finally {
      if (this.active() === entry) this.commandPending.set(false);
    }
  }

  private begin(intent: Intent): boolean {
    const actor = this.auth.readIdentity();
    if (
      !actor ||
      this.active() ||
      this.pending() ||
      this.drafts.busy() ||
      this.read.state().kind !== 'ready'
    )
      return false;
    this.reset();
    this.entry.set({ ...intent, actor, id: 'invitation:' + ++this.sequence });
    return true;
  }

  private async create() {
    const entry = this.active();
    if (
      !entry ||
      entry.action !== 'create' ||
      !this.canCreate() ||
      !this.choices.ready() ||
      this.uncertain()
    )
      return [{ kind: 'unavailable', fieldTree: this.form }];
    this.errorKey.set('');
    this.serverMessage.set('');
    const draft = this.form().value();
    try {
      await firstValueFrom(
        this.service.create(userIdentityPayload(draft)).pipe(takeUntil(this.cancelled)),
      );
      if (this.active() === entry) this.success('invitationSent');
      return;
    } catch (error: unknown) {
      if (this.active() !== entry) return;
      const failure = this.fail(error);
      const errors = mapServerFieldErrors(this.form, failure.fieldErrors, draft);
      return errors.length ? errors : undefined;
    }
  }

  private fail(error: unknown): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.uncertain.set(failure.outcome === 'uncertain');
    this.errorKey.set(
      failure.status === 401 || failure.status === 403
        ? 'authorization.forbidden.title'
        : this.uncertain()
          ? 'accountProfile.uncertain'
          : 'common.error',
    );
    this.serverMessage.set(failure.fieldErrors[userFormMessage] ?? '');
    return failure;
  }

  private success(key: string): void {
    this.reset();
    this.notices.success('users.' + key, 'platform-auth');
    this.read.refreshInBackground();
  }

  private reset(): void {
    this.cancelled.next();
    this.entry.set(null);
    this.commandPending.set(false);
    this.uncertain.set(false);
    this.errorKey.set('');
    this.serverMessage.set('');
    this.form().reset({ ...emptyUserIdentityDraft });
  }
}
