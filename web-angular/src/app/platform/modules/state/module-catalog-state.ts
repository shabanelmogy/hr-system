import { computed, inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { createScopedRead } from '../../../shared/data/public-api';
import { AuthSession } from '../../auth/session.public-api';
import { ModuleCatalogService } from '../services/module-catalog-service';
import { knownModules } from '../presentation/module-registry';
import { tenantWorkspaceAllowed } from '../presentation/module-access';
import { administrationModule } from '../presentation/administration-module';
import { LocalizationRuntime } from '../../localization/public-api';
@Injectable()
export class ModuleCatalogState {
  private readonly service = inject(ModuleCatalogService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private loadedAt = 0;
  private readonly read = createScopedRead(this.auth.readIdentity, tenantWorkspaceAllowed, () =>
    this.service.accessible().pipe(tap(() => (this.loadedAt = Date.now()))),
  );
  readonly state = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready' as const,
          modules: [
            ...knownModules(state.data),
            ...[
              administrationModule(
                this.auth.readIdentity(),
                (key) => this.locale.translate(key),
                this.branchesVisible(),
                this.crystalReportsVisible(),
              ),
            ].filter((module) => module !== null),
          ],
        }
      : state;
  });
  readonly branchesVisible = computed(() => {
    const actor = this.auth.readIdentity();
    const state = this.read.state();
    return (
      !!actor &&
      actor.permissions.includes('OrganizationalStructure:View') &&
      state.kind === 'ready' &&
      state.data.some(
        (module) =>
          module.code === 'hr' && module.submodules.some((area) => area.code === 'basic-data'),
      )
    );
  });
  readonly crystalReportsVisible = computed(() => {
    const actor = this.auth.readIdentity();
    const state = this.read.state();
    return (
      !!actor &&
      actor.sessionScope !== 'system' &&
      !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
      actor.permissions.includes('CrystalReports:View') &&
      state.kind === 'ready' &&
      state.data.some(
        (module) =>
          module.code === 'reporting' &&
          module.submodules.some((area) => area.code === 'analytics'),
      )
    );
  });
  retry(): void {
    this.read.retry();
  }
  refreshIfStale(): void {
    if (Date.now() - this.loadedAt >= 30_000) this.read.refresh();
  }
}
