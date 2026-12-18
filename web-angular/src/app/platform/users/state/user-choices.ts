import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { forkJoin, of, take, type Subscription } from 'rxjs';
import { AuthSession, type Session } from '../../auth/session.public-api';
import { UserService } from '../services/user-service';
import { userPermissions, type UserCompanyOption, type UserRoleOption } from '../types/user';

/** Role and company choices for the user form, loaded once per signed-in actor and context. */
@Injectable()
export class UserChoices {
  private readonly auth = inject(AuthSession);
  private readonly service = inject(UserService);
  private readonly destroy = inject(DestroyRef);
  private readonly owner = signal<Session | null>(null);
  private operation: Subscription | null = null;
  readonly state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly roles = signal<readonly UserRoleOption[]>([]);
  readonly companies = signal<readonly UserCompanyOption[]>([]);
  readonly ready = computed(() => this.state() === 'ready');
  readonly roleNames = computed(() => this.roles().map((role) => role.name));
  /** Only active companies can be assigned (web-next parity). */
  readonly companyIds = computed(() =>
    this.companies()
      .filter((company) => company.isActive)
      .map((company) => company.id),
  );

  constructor() {
    effect(() => {
      const actor = this.auth.readIdentity();
      untracked(() => {
        if (actor !== this.owner()) this.clear();
      });
    });
    this.destroy.onDestroy(() => this.operation?.unsubscribe());
  }

  load(): void {
    const actor = this.auth.readIdentity();
    if (
      !actor ||
      this.state() === 'loading' ||
      (this.state() === 'ready' && actor === this.owner())
    )
      return;
    this.owner.set(actor);
    this.state.set('loading');
    this.operation?.unsubscribe();
    // Role names are read only by actors who may assign them (Roles:View), as in web-next.
    const roles = actor.permissions.includes(userPermissions.viewRoles)
      ? this.service.roles()
      : of<readonly UserRoleOption[]>([]);
    this.operation = forkJoin([roles, this.service.companyOptions()])
      .pipe(take(1))
      .subscribe({
        next: ([roles, companies]) => {
          if (this.owner() !== this.auth.readIdentity()) return;
          this.roles.set(roles);
          this.companies.set(companies);
          this.state.set('ready');
        },
        error: () => {
          if (this.owner() === this.auth.readIdentity()) this.state.set('error');
        },
      });
  }

  companyName(id: number | null, language: string): string {
    const company = id === null ? null : this.companies().find((item) => item.id === id);
    if (!company) return '';
    return (language === 'ar' ? company.nameAr : company.nameEn).trim() || company.nameEn;
  }

  private clear(): void {
    this.operation?.unsubscribe();
    this.operation = null;
    this.owner.set(null);
    this.state.set('idle');
    this.roles.set([]);
    this.companies.set([]);
  }
}
