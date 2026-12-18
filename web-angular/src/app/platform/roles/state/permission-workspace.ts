import { computed, DestroyRef, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { firstValueFrom, fromEvent, map, takeUntil } from 'rxjs';
import { CommandFailure, createScopedRead, UnsavedChanges } from '../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../shared/ui/feedback/notifications.public-api';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { RoleService } from '../services/role-service';
import { hasCompanyGrant, roleGrants, type RoleClaim } from '../types/role';

export type PermissionKind = 'role' | 'user';
export interface PermissionChoice {
  key: string;
  module: string;
  screen: string;
  selected: boolean;
  effective: boolean;
  canGrant: boolean;
  inheritedFrom: readonly string[];
}
type Target = { actor: Session; kind: PermissionKind; id: string };
type Material = {
  name: string;
  company: string;
  readOnly: boolean;
  choices: readonly PermissionChoice[];
} & ({ kind: 'role'; claims: readonly RoleClaim[] } | { kind: 'user'; revision: number });

const readGrant = { role: roleGrants.viewPermissions, user: roleGrants.viewUserPermissions };
const editGrant = { role: roleGrants.editPermissions, user: roleGrants.editUserPermissions };

@Injectable()
export class PermissionWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly api = inject(RoleService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly lifetime = new AbortController();
  private readonly route = signal<{ kind: PermissionKind; id: string } | null>(null);
  private readonly target = computed<Target | null>(() => {
    const route = this.route();
    const actor = this.actor();
    return route && actor ? { ...route, actor } : null;
  });
  readonly read = createScopedRead(
    this.target,
    ({ actor, kind }) => hasCompanyGrant(actor, readGrant[kind]),
    (target) => this.load(target),
  );
  readonly material = computed(() => {
    const snapshot = this.read.state();
    return snapshot.kind === 'ready' ? snapshot.data : null;
  });
  readonly draft = linkedSignal<Material | null, { selected: readonly string[] }>({
    source: this.material,
    computation: (material) => ({
      selected:
        material?.choices.filter((choice) => choice.selected).map((choice) => choice.key) ?? [],
    }),
  });
  readonly form = form(this.draft, {
    submission: { action: () => this.save(), ignoreValidators: 'none' },
  });
  readonly selection = computed(() => new Set(this.draft().selected));
  readonly pending = signal(false);
  readonly failure = linkedSignal<Target | null, string>({
    source: this.target,
    computation: () => '',
  });
  readonly needsReload = linkedSignal<Target | null, boolean>({
    source: this.target,
    computation: () => false,
  });
  readonly writable = computed(() => {
    const target = this.target();
    const material = this.material();
    return (
      !!target &&
      !!material &&
      !material.readOnly &&
      hasCompanyGrant(target.actor, editGrant[target.kind], true)
    );
  });
  readonly dirty = computed(() => {
    const current = this.selection();
    return (
      this.material()?.choices.some((choice) => choice.selected !== current.has(choice.key)) ??
      false
    );
  });
  private readonly revision = linkedSignal<ReadonlySet<string>, number>({
    source: this.selection,
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });

  constructor() {
    const unregister = inject(UnsavedChanges).register({
      read: () => ({
        active: this.target() !== null,
        identity: 'permissions:' + (this.target()?.kind ?? '') + ':' + (this.target()?.id ?? ''),
        revision: this.revision(),
        unsaved: this.dirty(),
        pending: this.pending(),
      }),
      invalidate: () => this.route.set(null),
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  connect(kind: PermissionKind, id: string): void {
    this.route.set({ kind, id });
  }

  setChoices(choices: readonly PermissionChoice[], selected: boolean): void {
    if (!this.writable() || this.pending() || this.needsReload()) return;
    const next = new Set(this.selection());
    for (const choice of choices) {
      if (selected && choice.canGrant) next.add(choice.key);
      if (!selected) next.delete(choice.key);
    }
    this.draft.set({ selected: [...next] });
    this.failure.set('');
  }

  reload(): void {
    if (this.pending()) return;
    this.failure.set('');
    this.needsReload.set(false);
    this.read.refresh();
  }

  private async save(): Promise<void> {
    const material = this.material();
    const target = this.target();
    if (
      !material ||
      !target ||
      !this.writable() ||
      !this.dirty() ||
      this.pending() ||
      this.needsReload()
    )
      return;
    this.pending.set(true);
    this.failure.set('');
    const selected = this.selection();
    if (material.kind === 'user' && selected.size > 2000) {
      this.failure.set('userPermissions.invalidSelection');
      this.pending.set(false);
      return;
    }
    try {
      const request =
        material.kind === 'role'
          ? this.api.saveRolePermissions(
              target.id,
              material.name,
              material.claims.map((claim) => ({
                ...claim,
                isSelected: selected.has(claim.displayValue),
              })),
            )
          : this.api.saveUserPermissions(target.id, [...selected], material.revision);
      await firstValueFrom(request.pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))));
      if (this.target() !== target) return;
      this.notices.success(
        material.kind === 'role' ? 'roles.permissionsUpdatedSuccessfully' : 'userPermissions.saved',
        'platform-auth',
      );
      this.read.refresh();
    } catch (error: unknown) {
      if (this.target() !== target) return;
      const conflict = error instanceof CommandFailure && error.status === 409;
      const uncertain = !(error instanceof CommandFailure) || error.outcome === 'uncertain';
      this.needsReload.set(conflict || uncertain);
      this.failure.set(
        conflict
          ? 'userPermissions.saveFailed'
          : uncertain
            ? 'accountProfile.uncertain'
            : 'roles.permissionsSaveFailed',
      );
    } finally {
      this.pending.set(false);
    }
  }

  private load(target: Target) {
    if (target.kind === 'role')
      return this.api.rolePermissions(target.id).pipe(
        map((role): Material => ({
          kind: 'role',
          name: role.name,
          company: '',
          readOnly: role.isSystem || role.isDeleted,
          claims: role.roleClaims,
          choices: role.roleClaims.map((claim) => ({
            key: claim.displayValue,
            module: claim.moduleCode,
            screen: claim.displayValue.split(':')[0] ?? claim.displayValue,
            selected: claim.isSelected,
            effective: claim.isSelected,
            canGrant: true,
            inheritedFrom: [],
          })),
        })),
      );
    return this.api.userPermissions(target.id, target.actor.companyId).pipe(
      map((user): Material => ({
        kind: 'user',
        name: user.userName,
        company: user.companyName,
        readOnly: false,
        revision: user.revision,
        choices: user.permissions.map((choice) => ({
          key: choice.permission,
          module: choice.moduleCode || 'platform',
          screen: choice.submoduleCode || choice.permission.split(':')[0] || choice.permission,
          selected: choice.isDirect,
          effective: choice.isEffective,
          canGrant: choice.canGrant || choice.isDirect,
          inheritedFrom: choice.inheritedFrom,
        })),
      })),
    );
  }
}
