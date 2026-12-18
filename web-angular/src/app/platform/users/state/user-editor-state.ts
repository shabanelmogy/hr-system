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
import { submit } from '@angular/forms/signals';
import { firstValueFrom, Subject, take, takeUntil, throwIfEmpty } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { CommandFailure, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import { mapServerFieldErrors, type CloseConsent } from '../../../shared/ui/public-api';
import { userFormMessage, UserService } from '../services/user-service';
import { userGrant, userPermissions, usersReadAllowed, type UserRecord } from '../types/user';
import {
  createUserForm,
  emptyUserDraft,
  parseUserDraft,
  repairDefaultCompany,
  userDraftKey,
  type UserDraft,
  type UserEditorMode,
} from '../validation/user-mutation';
import { UserChoices } from './user-choices';
import { UserReadState } from './user-read-state';

interface EditorEntry {
  readonly actor: Session;
  readonly serial: number;
  readonly mode: UserEditorMode;
  readonly user: UserRecord | null;
}

/** Create, edit and view dialog for one company user; commits once, then refreshes the page. */
@Injectable()
export class UserEditorState {
  private readonly auth = inject(AuthSession);
  private readonly service = inject(UserService);
  private readonly reads = inject(UserReadState);
  readonly choices = inject(UserChoices);
  private readonly drafts = inject(UnsavedChanges);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroy = inject(DestroyRef);
  private readonly context = signal<EditorEntry | null>(null);
  private readonly baseline = signal(userDraftKey(emptyUserDraft));
  private readonly cancelled = new Subject<void>();
  private serial = 0;
  readonly mode = computed(() => this.context()?.mode ?? 'create');
  readonly user = computed(() => this.context()?.user ?? null);
  readonly passwordVisible = signal(false);
  readonly uncertain = signal(false);
  readonly feedback = signal('');
  /** Localized server message for errors that belong to no field (for example a seat limit). */
  readonly serverMessage = signal('');
  readonly form = createUserForm(
    {
      mode: this.mode,
      passwordVisible: this.passwordVisible,
      roles: () => this.choices.roleNames(),
      companies: () => this.choices.companyIds(),
    },
    { submission: { action: () => this.persist(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.form().submitting());
  readonly viewing = computed(() => this.mode() === 'view');
  readonly locked = computed(() => this.pending() || this.uncertain() || this.viewing());
  readonly revision = linkedSignal<UserDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly canCreate = computed(() =>
    userGrant(this.auth.readIdentity(), userPermissions.create, userPermissions.viewRoles),
  );
  readonly canEdit = computed(() =>
    userGrant(this.auth.readIdentity(), userPermissions.edit, userPermissions.viewRoles),
  );
  /** Changing another user's password needs its own grant on the API (Users:ResetPassword). */
  readonly canChangePassword = computed(() =>
    userGrant(this.auth.readIdentity(), userPermissions.resetPassword),
  );
  readonly active = computed(() => {
    const entry = this.context();
    return !!entry && entry.actor === this.auth.readIdentity() && usersReadAllowed(entry.actor);
  });
  readonly identity = computed(() => 'user:' + (this.context()?.serial ?? 0));
  readonly unsaved = computed(
    () => this.active() && !this.viewing() && userDraftKey(this.form().value()) !== this.baseline(),
  );

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        identity: this.identity(),
        revision: this.revision(),
        active: this.active(),
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => this.invalidate(),
    });
    effect(() => {
      const entry = this.context();
      if (entry && (entry.actor !== this.auth.readIdentity() || !usersReadAllowed(entry.actor)))
        untracked(() => this.invalidate());
    });
    this.destroy.onDestroy(() => {
      unregister();
      this.invalidate();
      this.cancelled.complete();
    });
  }

  create(): void {
    if (!this.canCreate() || !this.idle()) return;
    this.begin('create', null);
  }

  edit(user: UserRecord): void {
    if (!this.canEdit() || !this.idle() || user.lifecycleStatus !== 'active') return;
    if (user.id === this.auth.readIdentity()?.userId) return;
    this.begin('edit', user);
  }

  view(user: UserRecord): void {
    if (!usersReadAllowed(this.auth.readIdentity()) || !this.idle()) return;
    this.begin('view', user);
  }

  private idle(): boolean {
    return !this.active() && !this.pending() && !this.drafts.busy();
  }

  private begin(mode: UserEditorMode, user: UserRecord | null): void {
    const actor = this.auth.readIdentity();
    if (!actor) return;
    this.choices.load();
    this.context.set({ actor, serial: ++this.serial, mode, user });
    this.feedback.set('');
    this.serverMessage.set('');
    this.uncertain.set(false);
    this.passwordVisible.set(false);
    this.reset(
      user
        ? {
            ...emptyUserDraft,
            firstName: user.firstName,
            lastName: user.lastName,
            userName: user.userName,
            email: user.email,
            roles: [...user.roles],
            companyIds: [...user.companyIds],
            defaultCompanyId: user.defaultCompanyId ?? 0,
          }
        : { ...emptyUserDraft },
    );
  }

  private reset(draft: UserDraft): void {
    this.form().reset(draft);
    this.baseline.set(userDraftKey(draft));
  }

  togglePassword(): void {
    if (this.mode() !== 'edit' || this.locked() || !this.canChangePassword()) return;
    const visible = !this.passwordVisible();
    this.passwordVisible.set(visible);
    if (!visible) {
      this.form.password().value.set('');
      this.form.confirmPassword().value.set('');
    }
  }

  companiesChanged(values: readonly (string | number)[]): void {
    if (!this.active() || this.locked() || values.some((value) => typeof value !== 'number'))
      return;
    const ids = values.filter((value): value is number => typeof value === 'number');
    if (JSON.stringify(this.form.companyIds().value()) !== JSON.stringify(ids))
      this.form.companyIds().value.set(ids);
    const current = this.form.defaultCompanyId().value(),
      next = repairDefaultCompany(ids, current);
    if (next !== current) this.form.defaultCompanyId().value.set(next);
  }

  save(): Promise<boolean> | false {
    const writable = this.mode() === 'create' ? this.canCreate() : this.canEdit();
    return this.active() && !this.viewing() && writable && !this.locked() && this.choices.ready()
      ? submit(this.form)
      : false;
  }

  private async persist() {
    const entry = this.context();
    if (!entry || entry.mode === 'view' || !this.current(entry) || this.uncertain())
      return [{ kind: 'unavailable', fieldTree: this.form }];
    const draft = this.form().value();
    const parsed = parseUserDraft(
      draft,
      entry.mode,
      this.passwordVisible(),
      this.choices.roleNames(),
      this.choices.companyIds(),
    );
    let updated = false;
    try {
      if (entry.mode === 'create')
        await firstValueFrom(
          this.service
            .create({ ...parsed.mutation, password: parsed.password ?? '' })
            .pipe(take(1), takeUntil(this.cancelled), throwIfEmpty()),
        );
      else if (entry.user) {
        await firstValueFrom(
          this.service
            .update(entry.user.id, parsed.mutation)
            .pipe(take(1), takeUntil(this.cancelled), throwIfEmpty()),
        );
        updated = true;
        if (parsed.password)
          await firstValueFrom(
            this.service
              .changePassword(entry.user.id, parsed.password, draft.confirmPassword)
              .pipe(take(1), takeUntil(this.cancelled), throwIfEmpty()),
          );
      }
      if (!this.current(entry)) return;
      this.invalidate();
      this.notices.success(
        entry.mode === 'create' ? 'users.created' : 'users.updated',
        'platform-auth',
      );
      this.reads.refresh();
      return;
    } catch (error: unknown) {
      if (!this.current(entry)) return;
      const failure =
        error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
      this.uncertain.set(failure.outcome === 'uncertain');
      // The profile update is idempotent: after a rejected password change the list shows the
      // saved profile and a retry repeats the same update before the corrected password.
      if (updated) this.reads.refresh();
      const denied = failure.status === 401 || failure.status === 403;
      this.feedback.set(
        denied
          ? 'authorization.forbidden.title'
          : failure.outcome === 'uncertain'
            ? 'accountProfile.uncertain'
            : 'common.error',
      );
      this.serverMessage.set(failure.fieldErrors[userFormMessage] ?? '');
      const errors = mapServerFieldErrors(this.form, failure.fieldErrors, draft);
      return errors.length ? errors : undefined;
    }
  }

  private current(entry: EditorEntry): boolean {
    return !this.destroy.destroyed && this.context() === entry && this.active();
  }

  close(consent: CloseConsent): void {
    if (
      !this.active() ||
      this.pending() ||
      consent.identity !== this.identity() ||
      consent.revision !== this.revision()
    )
      return;
    const refresh = this.uncertain();
    this.invalidate();
    if (refresh) this.reads.refresh();
  }

  private invalidate(): void {
    this.cancelled.next();
    this.context.set(null);
    this.uncertain.set(false);
    this.feedback.set('');
    this.serverMessage.set('');
    this.passwordVisible.set(false);
    this.reset({ ...emptyUserDraft });
  }
}
