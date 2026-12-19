import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { CommandFailure } from '../../../shared/data/public-api';
import { AuthSession } from '../../auth/session.public-api';
import type { UserRecord } from '../types/user';
import {
  branchAccessEditAllowed,
  branchAccessReadAllowed,
  type UserBranchAccessBranchOption,
  type UserBranchAccessMode,
  type UserBranchAccessRecord,
} from '../types/user-branch-access';
import { UserService } from '../services/user-service';

@Injectable()
export class UserBranchAccessState {
  private readonly service = inject(UserService);
  private readonly auth = inject(AuthSession);
  private readonly destroyRef = inject(DestroyRef);
  private requestId = 0;

  readonly target = signal<UserRecord | null>(null);
  readonly active = computed(() => this.target() !== null);
  readonly status = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly pending = signal(false);
  readonly conflict = signal(false);
  readonly validationError = signal<'branchesRequired' | null>(null);
  readonly saveError = signal(false);
  readonly record = signal<UserBranchAccessRecord | null>(null);
  readonly mode = signal<UserBranchAccessMode>('AllBranches');
  readonly selectedBranchIds = signal<readonly number[]>([]);
  readonly saved = new Subject<void>();

  readonly availableBranches = computed<readonly UserBranchAccessBranchOption[]>(
    () => this.record()?.availableBranches ?? [],
  );
  readonly canView = computed(() => branchAccessReadAllowed(this.auth.readIdentity()));
  readonly canEdit = computed(() => branchAccessEditAllowed(this.auth.readIdentity()));
  readonly dirty = computed(() => {
    const initial = this.record();
    if (!initial) return false;
    if (this.mode() !== initial.mode) return true;
    const a = [...this.selectedBranchIds()].sort((x, y) => x - y);
    const b = [...initial.selectedBranchIds].sort((x, y) => x - y);
    return a.length !== b.length || a.some((id, index) => id !== b[index]);
  });

  open(user: UserRecord): void {
    if (!this.canView() || this.pending()) return;
    this.target.set(user);
    this.resetMessages();
    this.load(user.id);
  }

  reload(): void {
    const user = this.target();
    if (!user || this.pending()) return;
    this.resetMessages();
    this.load(user.id);
  }

  close(): void {
    if (this.pending()) return;
    this.requestId++;
    this.target.set(null);
    this.record.set(null);
    this.status.set('idle');
    this.resetMessages();
  }

  setMode(mode: UserBranchAccessMode): void {
    if (!this.canEdit() || this.pending()) return;
    this.mode.set(mode);
    if (mode === 'AllBranches') {
      this.validationError.set(null);
    }
  }

  setBranchIds(ids: readonly number[]): void {
    if (!this.canEdit() || this.pending()) return;
    this.selectedBranchIds.set([...new Set(ids)].sort((a, b) => a - b));
    if (this.selectedBranchIds().length > 0) {
      this.validationError.set(null);
    }
  }

  save(): void {
    const user = this.target();
    const initial = this.record();
    if (!user || !initial || !this.canEdit() || this.pending()) return;

    this.conflict.set(false);
    this.saveError.set(false);

    const mode = this.mode();
    const branchIds = mode === 'SelectedBranches' ? [...this.selectedBranchIds()] : [];
    if (mode === 'SelectedBranches' && branchIds.length === 0) {
      this.validationError.set('branchesRequired');
      return;
    }

    this.validationError.set(null);
    this.pending.set(true);
    const subscription = this.service
      .replaceBranchAccess(user.id, {
        mode,
        branchIds,
        expectedRevision: initial.revision,
      })
      .subscribe({
        next: () => {
          this.pending.set(false);
          this.saved.next();
          this.close();
        },
        error: (error: unknown) => {
          this.pending.set(false);
          if (error instanceof CommandFailure && error.status === 409) {
            this.conflict.set(true);
          } else {
            this.saveError.set(true);
          }
        },
      });
    this.destroyRef.onDestroy(() => subscription.unsubscribe());
  }

  private load(userId: string): void {
    const current = ++this.requestId;
    this.status.set('loading');
    const subscription = this.service.branchAccess(userId).subscribe({
      next: (data) => {
        if (current !== this.requestId) return;
        this.record.set(data);
        this.mode.set(data.mode);
        this.selectedBranchIds.set([...data.selectedBranchIds]);
        this.status.set('ready');
      },
      error: () => {
        if (current !== this.requestId) return;
        this.status.set('error');
      },
    });
    this.destroyRef.onDestroy(() => subscription.unsubscribe());
  }

  private resetMessages(): void {
    this.conflict.set(false);
    this.validationError.set(null);
    this.saveError.set(false);
  }
}
