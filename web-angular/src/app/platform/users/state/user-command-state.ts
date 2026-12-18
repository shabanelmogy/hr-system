import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { form, metadata, MAX_LENGTH, REQUIRED, validate } from '@angular/forms/signals';
import { firstValueFrom, Subject, take, takeUntil, throwIfEmpty, type Observable } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { CommandFailure, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import { userFormMessage, UserService } from '../services/user-service';
import { userGrant, userPermissions, usersReadAllowed, type UserRecord } from '../types/user';

export type UserCommand = 'toggle' | 'unlock' | 'revoke' | 'archive' | 'restore';

interface CommandEntry {
  readonly actor: Session;
  readonly serial: number;
  readonly command: UserCommand;
  readonly user: UserRecord;
}

const grants: Readonly<Record<UserCommand, string>> = {
  toggle: userPermissions.setStatus,
  unlock: userPermissions.unlock,
  // The session revocation endpoint is authorized by Users:Edit.
  revoke: userPermissions.edit,
  archive: userPermissions.archive,
  restore: userPermissions.restore,
};

/** Status, unlock, session, archive and restore commands; one explicit target at a time. */
@Injectable()
export class UserCommandState {
  private readonly auth = inject(AuthSession);
  private readonly service = inject(UserService);
  private readonly drafts = inject(UnsavedChanges);
  private readonly notices = inject(FeedbackNotifications);
  private readonly destroy = inject(DestroyRef);
  private readonly context = signal<CommandEntry | null>(null);
  private readonly cancelled = new Subject<void>();
  private readonly refreshed = new Subject<void>();
  private serial = 0;
  readonly changed = this.refreshed.asObservable();
  readonly pending = signal(false);
  readonly feedback = signal('');
  /** Localized server message for a rejected command (for example the own-account rule). */
  readonly serverMessage = signal('');
  readonly reason = form(signal({ reason: '' }), (path) => {
    metadata(path.reason, REQUIRED, () => true);
    metadata(path.reason, MAX_LENGTH, () => 1000);
    validate(path.reason, ({ value }) =>
      !value().trim()
        ? { kind: 'required' }
        : value().length > 1000
          ? { kind: 'maxLength' }
          : undefined,
    );
  });
  readonly active = computed(() => {
    const entry = this.context();
    return !!entry && entry.actor === this.auth.readIdentity() && usersReadAllowed(entry.actor);
  });
  readonly command = computed(() => (this.active() ? (this.context()?.command ?? null) : null));
  readonly user = computed(() => (this.active() ? (this.context()?.user ?? null) : null));

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        identity: 'user-command:' + (this.context()?.serial ?? 0),
        revision: 0,
        active: this.active(),
        pending: this.pending(),
        unsaved: this.command() === 'archive' && !!this.reason.reason().value().trim(),
      }),
      invalidate: () => this.invalidate(),
    });
    effect(() => {
      const actor = this.auth.readIdentity();
      untracked(() => {
        if (this.context() && this.context()?.actor !== actor) this.invalidate();
      });
    });
    this.destroy.onDestroy(() => {
      unregister();
      this.invalidate();
      this.cancelled.complete();
      this.refreshed.complete();
    });
  }

  allowed(command: UserCommand, user: UserRecord): boolean {
    const actor = this.auth.readIdentity();
    if (!actor || !userGrant(actor, grants[command]) || user.id === actor.userId) return false;
    if (user.lifecycleStatus === 'archived') return command === 'restore';
    if (command === 'restore') return false;
    // web-next offers unlock only for a locked account that is not disabled.
    return command !== 'unlock' || (user.isLocked && !user.isDisabled);
  }

  request(command: UserCommand, user: UserRecord): void {
    if (this.active() || this.pending() || this.drafts.requiresDecision()) return;
    if (!this.allowed(command, user)) return;
    const actor = this.auth.readIdentity();
    if (!actor) return;
    this.context.set({ actor, serial: ++this.serial, command, user });
    this.feedback.set('');
    this.serverMessage.set('');
    this.reason().reset({ reason: '' });
    // Unlocking is safe and reversible, so it runs without a confirmation (web-next parity).
    if (command === 'unlock') void this.confirm();
  }

  async confirm(): Promise<void> {
    const entry = this.context();
    if (!entry || !this.current(entry) || this.pending()) return;
    if (entry.command === 'archive') {
      this.reason.reason().markAsTouched();
      if (this.reason.reason().invalid()) return;
    }
    this.pending.set(true);
    this.feedback.set('');
    this.serverMessage.set('');
    try {
      await firstValueFrom(
        this.run(entry).pipe(take(1), takeUntil(this.cancelled), throwIfEmpty()),
      );
      if (!this.current(entry)) return;
      this.invalidate();
      this.notices.success(successKey(entry), 'platform-auth');
      this.refreshed.next();
    } catch (error: unknown) {
      if (!this.current(entry)) return;
      const failure = error instanceof CommandFailure ? error : null;
      const status = failure?.status ?? null;
      this.feedback.set(
        status === 401 || status === 403
          ? 'authorization.forbidden.title'
          : !failure || failure.outcome === 'uncertain'
            ? 'accountProfile.uncertain'
            : 'common.error',
      );
      this.serverMessage.set(failure?.fieldErrors[userFormMessage] ?? '');
      // An unlock has no dialog; surface its failure as an error notice instead.
      if (entry.command === 'unlock') {
        this.invalidate();
        this.notices.failure('common.error');
      }
      if (!failure || failure.outcome === 'uncertain') this.refreshed.next();
    } finally {
      if (this.context() === entry) this.pending.set(false);
    }
  }

  close(): void {
    if (this.pending()) return;
    this.invalidate();
  }

  private run(entry: CommandEntry): Observable<void> {
    const id = entry.user.id;
    switch (entry.command) {
      case 'toggle':
        return this.service.toggle(id);
      case 'unlock':
        return this.service.unlock(id);
      case 'revoke':
        return this.service.revokeSessions(id);
      case 'archive':
        return this.service.archive(id, this.reason.reason().value().trim());
      case 'restore':
        return this.service.restore(id);
    }
  }

  private current(entry: CommandEntry): boolean {
    return !this.destroy.destroyed && this.context() === entry && this.active();
  }

  private invalidate(): void {
    this.cancelled.next();
    this.context.set(null);
    this.pending.set(false);
    this.feedback.set('');
    this.serverMessage.set('');
  }
}

function successKey(entry: CommandEntry): string {
  switch (entry.command) {
    case 'toggle':
      return entry.user.isDisabled ? 'users.enabled' : 'users.disabled';
    case 'unlock':
      return 'users.unlocked';
    case 'revoke':
      return 'users.revoked';
    case 'archive':
      return 'users.archived';
    case 'restore':
      return 'users.restored';
  }
}
