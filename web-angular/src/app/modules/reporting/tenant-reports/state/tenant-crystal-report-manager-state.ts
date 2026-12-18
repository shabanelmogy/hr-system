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
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  form,
  MAX_LENGTH,
  metadata,
  REQUIRED,
  validate,
  type FieldTree,
} from '@angular/forms/signals';
import { filter, firstValueFrom, takeUntil } from 'rxjs';
import { AuthSession, type Session } from '../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../platform/localization/public-api';
import {
  CommandFailure,
  createScopedRead,
  downloadBlob,
  UnsavedChanges,
} from '../../../../shared/data/public-api';
import { FeedbackNotifications, type CollectionSource } from '../../../../shared/ui/public-api';
import { tenantCrystalReportCapabilities, tenantReportAllowed } from '../policy.public-api';
import { TenantCrystalReportManagerService } from '../services/tenant-crystal-report-manager-service';
import {
  crystalReportFileError,
  type DiscoveredCrystalReport,
  type TenantCrystalReportAccessGrant,
  type TenantCrystalReportDetail,
  type TenantCrystalReportListItem,
  type TenantCrystalReportRight,
  type TenantCrystalReportRoleOption,
  type TenantCrystalReportStatus,
} from '../types/tenant-crystal-report';

export interface TenantCrystalCreateDraft {
  readonly entityKey: string;
  readonly description: string;
  readonly file: File | null;
}

export interface TenantCrystalRevisionDraft {
  readonly file: File | null;
}

interface ManagerCriteria {
  readonly entityKey: string;
  readonly search: string;
  readonly status: TenantCrystalReportStatus | '';
  readonly pageIndex: number;
  readonly pageSize: number;
}

export interface ManagerFeedback {
  readonly tone: 'success' | 'warning' | 'error';
  readonly message: string;
}

const initialCriteria: ManagerCriteria = {
  entityKey: '',
  search: '',
  status: '',
  pageIndex: 0,
  pageSize: 10,
};

const emptyCreateDraft: TenantCrystalCreateDraft = {
  entityKey: '',
  description: '',
  file: null,
};

const emptyRevisionDraft: TenantCrystalRevisionDraft = {
  file: null,
};

@Injectable()
export class TenantCrystalReportManagerState {
  readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(TenantCrystalReportManagerService);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly destroy = inject(DestroyRef);
  private readonly actorChanges = toObservable(this.actor);

  readonly capabilities = computed(() => tenantCrystalReportCapabilities(this.actor()));
  readonly criteria = linkedSignal<Session | null, ManagerCriteria>({
    source: this.actor,
    computation: () => initialCriteria,
  });
  private readonly refreshTick = signal(0);

  readonly entitiesRead = createScopedRead(this.actor, tenantReportAllowed, () =>
    this.service.listSupportedEntities(),
  );
  readonly entities = computed(() => {
    const state = this.entitiesRead.state();
    return state.kind === 'ready' ? state.data : [];
  });

  private readonly listSpec = computed(() => {
    const actor = this.actor();
    return actor ? { actor, criteria: this.criteria(), revision: this.refreshTick() } : null;
  });
  readonly listRead = createScopedRead(
    this.listSpec,
    ({ actor }) => tenantReportAllowed(actor),
    ({ criteria }) =>
      this.service.listForManagement({
        ...(criteria.entityKey ? { entityKey: criteria.entityKey } : {}),
        ...(criteria.search.trim() ? { search: criteria.search.trim() } : {}),
        ...(criteria.status ? { status: criteria.status } : {}),
        page: criteria.pageIndex + 1,
        pageSize: criteria.pageSize,
      }),
  );

  readonly source = computed<CollectionSource<TenantCrystalReportListItem>>(() => {
    const { pageIndex, pageSize, ...filters } = this.criteria();
    const query = {
      scopeKey: 'tenant-crystal-reports:' + (this.actor()?.companyId ?? ''),
      criteriaKey: JSON.stringify(filters),
      pageIndex,
      pageSize,
    };
    const state = this.listRead.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: state.data.items,
            total: state.data.totalCount,
            hasNextPage: (pageIndex + 1) * pageSize < state.data.totalCount,
          },
        }
      : { query, kind: state.kind };
  });

  readonly createOpen = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly importOpen = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly detailOpen = linkedSignal(() => {
    this.actor();
    return false;
  });
  readonly detailId = linkedSignal<Session | null, string | null>({
    source: this.actor,
    computation: () => null,
  });
  readonly detail = linkedSignal<Session | null, TenantCrystalReportDetail | null>({
    source: this.actor,
    computation: () => null,
  });
  readonly detailLoading = signal(false);
  readonly detailError = signal('');

  readonly archiveTarget = linkedSignal<Session | null, TenantCrystalReportListItem | null>({
    source: this.actor,
    computation: () => null,
  });

  readonly candidates = linkedSignal<Session | null, readonly DiscoveredCrystalReport[]>({
    source: this.actor,
    computation: () => [],
  });
  readonly candidatesLoading = signal(false);
  readonly candidatesError = signal('');
  readonly candidateEntity = linkedSignal(() => {
    this.actor();
    return '';
  });
  readonly candidateSearch = linkedSignal(() => {
    this.actor();
    return '';
  });

  readonly roles = linkedSignal<Session | null, readonly TenantCrystalReportRoleOption[]>({
    source: this.actor,
    computation: () => [],
  });
  readonly rolesLoading = signal(false);
  readonly rolesError = signal('');
  readonly grantsDraft = linkedSignal<Session | null, readonly TenantCrystalReportAccessGrant[]>({
    source: this.actor,
    computation: () => [],
  });
  readonly accessDirty = signal(false);
  readonly accessRevision = signal(0);

  readonly pending = signal(false);
  readonly feedback = signal<ManagerFeedback | null>(null);

  readonly createForm: FieldTree<TenantCrystalCreateDraft> = form(
    signal<TenantCrystalCreateDraft>({ ...emptyCreateDraft }),
    (path) => {
      metadata(path.entityKey, REQUIRED, () => true);
      validate(path.entityKey, ({ value }) =>
        value().trim() ? undefined : { kind: 'entityRequired' },
      );
      metadata(path.description, MAX_LENGTH, () => 500);
      validate(path.description, ({ value }) =>
        value().length > 500 ? { kind: 'descriptionLength' } : undefined,
      );
      metadata(path.file, REQUIRED, () => true);
      validate(path.file, ({ value }) => {
        const error = crystalReportFileError(value());
        return error === 'required'
          ? { kind: 'fileRequired' }
          : error === 'invalid'
            ? { kind: 'invalidFile' }
            : undefined;
      });
    },
    { submission: { action: () => this.submitCreate(), ignoreValidators: 'none' } },
  );

  readonly revisionForm: FieldTree<TenantCrystalRevisionDraft> = form(
    signal<TenantCrystalRevisionDraft>({ ...emptyRevisionDraft }),
    (path) => {
      metadata(path.file, REQUIRED, () => true);
      validate(path.file, ({ value }) => {
        const error = crystalReportFileError(value());
        return error === 'required'
          ? { kind: 'fileRequired' }
          : error === 'invalid'
            ? { kind: 'invalidFile' }
            : undefined;
      });
    },
    { submission: { action: () => this.submitRevision(), ignoreValidators: 'none' } },
  );

  readonly createRevision = linkedSignal<TenantCrystalCreateDraft, number>({
    source: () => this.createForm().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });

  readonly detailDraftRevision = computed(
    () => this.accessRevision() + (this.revisionForm().value().file ? 1000 : 0),
  );
  readonly detailUnsaved = computed(
    () => this.detailOpen() && (this.accessDirty() || this.revisionForm().dirty()),
  );

  constructor() {
    this.actorChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.pending.set(false);
      this.feedback.set(null);
      this.detailLoading.set(false);
      this.detailError.set('');
      this.candidatesLoading.set(false);
      this.candidatesError.set('');
      this.rolesLoading.set(false);
      this.rolesError.set('');
      this.accessDirty.set(false);
      this.createForm().reset({ ...emptyCreateDraft });
      this.revisionForm().reset({ ...emptyRevisionDraft });
    });

    effect(() => {
      const state = this.listRead.state();
      if (state.kind !== 'ready') return;
      const totalPages = Math.max(1, Math.ceil(state.data.totalCount / this.criteria().pageSize));
      const current = this.criteria().pageIndex;
      if (current >= totalPages) {
        untracked(() => this.patchCriteria({ pageIndex: totalPages - 1 }));
      }
    });

    const unregisterCreate = this.drafts.register({
      read: () => ({
        identity: 'tenant-crystal-create',
        revision: this.createRevision(),
        active: this.createOpen(),
        unsaved: this.createOpen() && this.createForm().dirty(),
        pending: this.pending(),
      }),
      invalidate: () => this.resetCreate(),
    });

    const unregisterDetail = this.drafts.register({
      read: () => ({
        identity: 'tenant-crystal-detail:' + (this.detailId() ?? ''),
        revision: this.detailDraftRevision(),
        active: this.detailOpen(),
        unsaved: this.detailUnsaved(),
        pending: this.pending(),
      }),
      invalidate: () => this.resetDetail(),
    });

    this.destroy.onDestroy(() => {
      unregisterCreate();
      unregisterDetail();
    });
  }

  patchCriteria(patch: Partial<ManagerCriteria>): void {
    this.criteria.update((current) => {
      const next = { ...current, ...patch };
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }

  reload(): void {
    this.feedback.set(null);
    this.entitiesRead.refresh();
    this.refreshTick.update((value) => value + 1);
  }

  dismissFeedback(): void {
    this.feedback.set(null);
  }

  openCreate(): void {
    if (!this.capabilities().create || this.pending()) return;
    this.feedback.set(null);
    this.createForm().reset({ ...emptyCreateDraft });
    this.createOpen.set(true);
  }

  setCreateEntity(entityKey: string): void {
    this.createForm.entityKey().value.set(entityKey);
    this.createForm.entityKey().markAsTouched();
  }

  closeCreate(): void {
    this.resetCreate();
  }

  private resetCreate(): void {
    this.createOpen.set(false);
    this.createForm().reset({ ...emptyCreateDraft });
  }

  async submitCreate(): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().create || this.pending()) return;
    const value = this.createForm().value();
    if (!value.file || !value.entityKey.trim()) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const description = value.description.trim();
      await firstValueFrom(
        this.service
          .create({
            entityKey: value.entityKey,
            ...(description ? { description } : {}),
            file: value.file,
          })
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.resetCreate();
      this.notices.success('crystalReports.created', 'reporting');
      this.refreshTick.update((tick) => tick + 1);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      this.feedback.set({
        tone: 'error',
        message: this.text(
          error instanceof CommandFailure && error.outcome === 'uncertain'
            ? 'common.error'
            : 'crystalReports.createError',
        ),
      });
    } finally {
      this.pending.set(false);
    }
  }

  openImport(): void {
    if (!this.capabilities().create || this.pending()) return;
    this.feedback.set(null);
    this.candidateSearch.set('');
    this.importOpen.set(true);
    void this.loadCandidates();
  }

  closeImport(): void {
    if (this.pending()) return;
    this.importOpen.set(false);
  }

  selectCandidateEntity(entityKey: string): void {
    this.candidateEntity.set(entityKey);
    void this.loadCandidates();
  }

  async loadCandidates(): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().create) return;
    const entityKey = this.candidateEntity();
    this.candidatesLoading.set(true);
    this.candidatesError.set('');
    try {
      const items = await firstValueFrom(
        this.service
          .listDeploymentCandidates(entityKey || undefined)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.candidates.set(items);
    } catch {
      if (this.actor() !== actor) return;
      this.candidatesError.set(this.text('crystalReports.catalogError'));
    } finally {
      this.candidatesLoading.set(false);
    }
  }

  async importCandidate(candidate: DiscoveredCrystalReport): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().create || this.pending()) return;
    if (candidate.isImported || !candidate.isImportable) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(
        this.service
          .importDeployment({
            sourceId: candidate.sourceId,
            expectedSha256: candidate.sha256,
          })
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.notices.success('crystalReports.importSuccess', 'reporting');
      this.refreshTick.update((tick) => tick + 1);
      await this.loadCandidates();
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      if (this.isConflict(error)) {
        this.feedback.set({
          tone: 'warning',
          message: this.text('crystalReports.conflictReloaded'),
        });
        this.refreshTick.update((tick) => tick + 1);
        await this.loadCandidates();
      } else {
        this.feedback.set({ tone: 'error', message: this.text('crystalReports.importError') });
      }
    } finally {
      this.pending.set(false);
    }
  }

  openDetail(row: TenantCrystalReportListItem): void {
    if (!this.capabilities().view) return;
    this.feedback.set(null);
    this.detailId.set(row.id);
    this.detail.set(null);
    this.detailError.set('');
    this.detailOpen.set(true);
    this.revisionForm().reset({ ...emptyRevisionDraft });
    this.accessDirty.set(false);
    void this.loadDetail(row.id);
    if (this.capabilities().access) void this.loadRoles();
  }

  closeDetail(): void {
    this.resetDetail();
  }

  private resetDetail(): void {
    this.detailOpen.set(false);
    this.detailId.set(null);
    this.detail.set(null);
    this.detailError.set('');
    this.grantsDraft.set([]);
    this.accessDirty.set(false);
    this.revisionForm().reset({ ...emptyRevisionDraft });
  }

  async loadDetail(id = this.detailId()): Promise<void> {
    const actor = this.actor();
    if (!actor || !id || !this.capabilities().view) return;
    this.detailLoading.set(true);
    this.detailError.set('');
    try {
      const report = await firstValueFrom(
        this.service
          .getDetail(id)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor || this.detailId() !== id) return;
      this.applyDetail(report);
    } catch {
      if (this.actor() !== actor || this.detailId() !== id) return;
      this.detailError.set(this.text('crystalReports.detailsError'));
    } finally {
      this.detailLoading.set(false);
    }
  }

  private applyDetail(report: TenantCrystalReportDetail): void {
    this.detail.set(report);
    this.grantsDraft.set(report.access.map((grant) => ({ ...grant, rights: [...grant.rights] })));
    this.accessDirty.set(false);
    this.accessRevision.update((value) => value + 1);
  }

  async loadRoles(): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().access) return;
    this.rolesLoading.set(true);
    this.rolesError.set('');
    try {
      const options = await firstValueFrom(
        this.service
          .listGrantRoleOptions()
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.roles.set(options);
    } catch {
      if (this.actor() !== actor) return;
      this.rolesError.set(this.text('crystalReports.rolesLoadError'));
    } finally {
      this.rolesLoading.set(false);
    }
  }

  async submitRevision(): Promise<void> {
    const actor = this.actor();
    const report = this.detail();
    const file = this.revisionForm().value().file;
    if (
      !actor ||
      !report ||
      !file ||
      report.isArchived ||
      !this.capabilities().upload ||
      this.pending()
    )
      return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(
        this.service
          .uploadVersion(report.id, file)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.revisionForm().reset({ ...emptyRevisionDraft });
      this.notices.success('crystalReports.versionUploaded', 'reporting');
      this.refreshTick.update((tick) => tick + 1);
      await this.loadDetail(report.id);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      await this.handleMutationError(error, report.id, 'crystalReports.uploadError');
    } finally {
      this.pending.set(false);
    }
  }

  async revalidateVersion(versionId: string): Promise<void> {
    const actor = this.actor();
    const report = this.detail();
    if (!actor || !report || report.isArchived || !this.capabilities().upload || this.pending())
      return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const updated = await firstValueFrom(
        this.service
          .revalidateVersion(report.id, versionId)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      const status = this.text('crystalReports.validationStates.' + updated.validationStatus);
      this.notices.success('crystalReports.revalidationCompleted', 'reporting', { status });
      this.refreshTick.update((tick) => tick + 1);
      await this.loadDetail(report.id);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      await this.handleMutationError(error, report.id, 'crystalReports.revalidationError');
    } finally {
      this.pending.set(false);
    }
  }

  async publishVersion(versionId: string): Promise<void> {
    const actor = this.actor();
    const report = this.detail();
    if (!actor || !report || report.isArchived || !this.capabilities().publish || this.pending())
      return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const updated = await firstValueFrom(
        this.service
          .publishVersion(report.id, versionId, report.rowVersion)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.applyDetail(updated);
      this.notices.success('crystalReports.published', 'reporting');
      this.refreshTick.update((tick) => tick + 1);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      await this.handleMutationError(error, report.id, 'crystalReports.publishError');
    } finally {
      this.pending.set(false);
    }
  }

  hasRight(roleId: string, right: TenantCrystalReportRight): boolean {
    return this.grantsDraft().some(
      (grant) => grant.roleId === roleId && grant.rights.includes(right),
    );
  }

  toggleRight(
    role: TenantCrystalReportRoleOption,
    right: TenantCrystalReportRight,
    checked: boolean,
  ): void {
    if (this.pending() || !this.capabilities().access) return;
    this.grantsDraft.update((current) => {
      const existing = current.find((grant) => grant.roleId === role.id);
      const prior = existing?.rights ?? [];
      const rights = checked
        ? Array.from(new Set([...prior, right]))
        : prior.filter((item) => item !== right);
      return [
        ...current.filter((grant) => grant.roleId !== role.id),
        ...(rights.length
          ? [{ roleId: role.id, roleName: existing?.roleName ?? role.name, rights }]
          : []),
      ];
    });
    this.accessDirty.set(true);
    this.accessRevision.update((value) => value + 1);
  }

  async saveAccess(): Promise<void> {
    const actor = this.actor();
    const report = this.detail();
    if (!actor || !report || !this.capabilities().access || this.pending()) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const grants = this.grantsDraft().map(({ roleId, rights }) => ({ roleId, rights }));
      await firstValueFrom(
        this.service
          .saveAccess(report.id, grants, report.rowVersion)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.notices.success('crystalReports.accessSaved', 'reporting');
      await this.loadDetail(report.id);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      await this.handleMutationError(error, report.id, 'crystalReports.accessError');
    } finally {
      this.pending.set(false);
    }
  }

  requestArchive(row: TenantCrystalReportListItem): void {
    if (!this.capabilities().remove || row.isArchived || this.pending()) return;
    this.archiveTarget.set(row);
  }

  cancelArchive(): void {
    if (!this.pending()) this.archiveTarget.set(null);
  }

  async confirmArchive(): Promise<void> {
    const actor = this.actor();
    const target = this.archiveTarget();
    if (!actor || !target || !this.capabilities().remove || this.pending()) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(
        this.service
          .archive(target.id, target.rowVersion)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      this.archiveTarget.set(null);
      this.notices.success('crystalReports.archiveSuccess', 'reporting');
      this.refreshTick.update((tick) => tick + 1);
    } catch (error: unknown) {
      if (this.actor() !== actor) return;
      this.archiveTarget.set(null);
      if (this.isConflict(error)) {
        this.feedback.set({
          tone: 'warning',
          message: this.text('crystalReports.conflictReloaded'),
        });
        this.refreshTick.update((tick) => tick + 1);
      } else {
        this.feedback.set({ tone: 'error', message: this.text('crystalReports.archiveError') });
      }
    } finally {
      this.pending.set(false);
    }
  }

  async downloadPublished(id: string, fallbackName: string): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().download || this.pending()) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const file = await firstValueFrom(
        this.service
          .downloadPublished(id, fallbackName)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      downloadBlob(file.blob, file.fileName);
    } catch {
      if (this.actor() !== actor) return;
      this.feedback.set({ tone: 'error', message: this.text('crystalReports.downloadError') });
    } finally {
      this.pending.set(false);
    }
  }

  async downloadVersion(reportId: string, versionId: string, fallbackName: string): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.capabilities().downloadVersion || this.pending()) return;
    this.pending.set(true);
    this.feedback.set(null);
    try {
      const file = await firstValueFrom(
        this.service
          .downloadVersion(reportId, versionId, fallbackName)
          .pipe(
            takeUntil(this.actorChanges.pipe(filter((next) => next !== actor))),
            takeUntilDestroyed(this.destroy),
          ),
      );
      if (this.actor() !== actor) return;
      downloadBlob(file.blob, file.fileName);
    } catch {
      if (this.actor() !== actor) return;
      this.feedback.set({ tone: 'error', message: this.text('crystalReports.downloadError') });
    } finally {
      this.pending.set(false);
    }
  }

  entityLabel(entityKey: string): string {
    const key = 'crystalReports.entities.' + entityKey;
    const translated = this.text(key);
    return translated === key ? entityKey : translated;
  }

  formatDateTime(iso: string | null): string {
    if (!iso) return '—';
    const date = new Date(iso);
    return Number.isNaN(date.valueOf())
      ? '—'
      : new Intl.DateTimeFormat(this.locale.language(), {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(date);
  }

  private isConflict(error: unknown): boolean {
    return error instanceof CommandFailure && error.status === 409;
  }

  private async handleMutationError(
    error: unknown,
    reportId: string,
    fallbackKey: string,
  ): Promise<void> {
    if (this.isConflict(error)) {
      this.feedback.set({ tone: 'warning', message: this.text('crystalReports.conflictReloaded') });
      this.refreshTick.update((tick) => tick + 1);
      await this.loadDetail(reportId);
      return;
    }
    this.feedback.set({ tone: 'error', message: this.text(fallbackKey) });
  }

  private text(key: string): string {
    return this.locale.translate(
      key,
      key.startsWith('crystalReports.') || key.startsWith('globalTemplates.')
        ? 'reporting'
        : 'core',
    );
  }
}
