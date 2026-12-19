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
  MAX_LENGTH,
  metadata,
  REQUIRED,
  validate,
  type FieldTree,
} from '@angular/forms/signals';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AuthSession, type Session } from '../../../../platform/auth/session.public-api';
import {
  CommandFailure,
  createScopedRead,
  UnsavedChanges,
} from '../../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../../shared/ui/feedback/notifications.public-api';
import {
  isDateOnly,
  mapServerFieldErrors,
  type CloseConsent,
  type CollectionSource,
} from '../../../../shared/ui/public-api';
import { orgStructureGrants, orgStructureReadAllowed } from '../policy.public-api';
import { OrgStructureService } from '../services/org-structure-service';
import {
  emptyOrgDraft,
  initialOrgQuery,
  itemToOrgDraft,
  type OrgDraft,
  type OrgItem,
  type OrgLookup,
  type OrgQuery,
  type OrgResource,
} from '../types/org-structure';

type Intent = 'create' | 'edit' | 'view' | 'archive' | 'restore' | 'approve' | 'reject';
type Entry = { action: Intent; id: number | null; token: string };
type ApproveDraft = { effectiveDate: string; expiryDate: string };
type RejectDraft = { reason: string };

@Injectable()
export class OrgStructureWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(OrgStructureService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly lifetime = new AbortController();
  private sequence = 0;

  readonly resource = signal<OrgResource>('departments');
  readonly criteria = linkedSignal<string, OrgQuery>({
    source: () => `${this.actor()?.companyId ?? ''}:${this.resource()}`,
    computation: () => initialOrgQuery,
  });

  private readonly spec = computed(() => {
    const actor = this.actor();
    return actor ? { actor, resource: this.resource(), query: this.criteria() } : null;
  });
  readonly read = createScopedRead(
    this.spec,
    ({ actor }) => orgStructureReadAllowed(actor),
    ({ resource, query }) => this.service.page(resource, query),
  );

  readonly source = computed<CollectionSource<OrgItem>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `org-structure:${this.resource()}:${this.actor()?.companyId ?? ''}`,
      criteriaKey: JSON.stringify(criteria),
      pageIndex: criteria.pageNumber - 1,
      pageSize: criteria.pageSize,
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

  readonly entry = linkedSignal<string, Entry | null>({
    source: () => `${this.actor()?.companyId ?? ''}:${this.resource()}`,
    computation: () => null,
  });

  private readonly detailSpec = computed(() => {
    const actor = this.actor();
    const entry = this.entry();
    return actor && entry && entry.id !== null
      ? { actor, resource: this.resource(), id: entry.id }
      : null;
  });
  readonly detail = createScopedRead(
    this.detailSpec,
    ({ actor }) => orgStructureReadAllowed(actor),
    ({ resource, id }) => this.service.detail(resource, id),
  );
  readonly row = computed(() => {
    const detail = this.detail.state();
    return detail.kind === 'ready' ? detail.data : null;
  });

  readonly branches = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor && this.resource() === 'departments' ? actor : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.branchLookup(),
  );
  readonly departments = createScopedRead(
    computed(() => {
      const actor = this.actor();
      const res = this.resource();
      return actor && (res === 'departments' || res === 'divisions') ? actor : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.lookup('departments'),
  );
  readonly divisions = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor && this.resource() === 'positions' ? actor : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.lookup('divisions'),
  );
  readonly jobTitles = createScopedRead(
    computed(() => {
      const actor = this.actor();
      const res = this.resource();
      return actor && (res === 'positions' || res === 'job-descriptions') ? actor : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.lookup('job-titles'),
  );
  readonly jobLevels = createScopedRead(
    computed(() => {
      const actor = this.actor();
      const res = this.resource();
      return actor && (res === 'positions' || res === 'job-titles') ? actor : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.lookup('job-levels'),
  );
  readonly costCenters = createScopedRead(
    computed(() => {
      const actor = this.actor();
      const res = this.resource();
      return actor && (res === 'departments' || res === 'divisions' || res === 'positions')
        ? actor
        : null;
    }),
    (actor) => orgStructureReadAllowed(actor),
    () => this.service.costCenterLookup(),
  );

  readonly editorOpen = computed(() => {
    const action = this.entry()?.action;
    return action === 'create' || action === 'edit' || action === 'view';
  });
  readonly decisionAction = computed<'approve' | 'reject' | null>(() => {
    const action = this.entry()?.action;
    return action === 'approve' || action === 'reject' ? action : null;
  });
  readonly lifecycleAction = computed<'archive' | 'restore' | null>(() => {
    const action = this.entry()?.action;
    return action === 'archive' || action === 'restore' ? action : null;
  });

  readonly commandPending = signal(false);
  readonly uncertain = signal(false);
  readonly error = signal('');

  readonly form: FieldTree<OrgDraft> = form(
    signal<OrgDraft>({ ...emptyOrgDraft }),
    (path) => {
      metadata(path.code, REQUIRED, () => true);
      metadata(path.code, MAX_LENGTH, () => 50);
      metadata(path.nameEn, REQUIRED, () => true);
      metadata(path.nameEn, MAX_LENGTH, () => 200);
      metadata(path.nameAr, REQUIRED, () => true);
      metadata(path.nameAr, MAX_LENGTH, () => 200);
      metadata(path.descriptionEn, MAX_LENGTH, () => 2000);
      metadata(path.descriptionAr, MAX_LENGTH, () => 2000);
      metadata(path.currencyCode, MAX_LENGTH, () => 3);
      metadata(path.version, MAX_LENGTH, () => 30);

      validate(path.code, ({ value }) => {
        const text = value().trim();
        if (!text) return { kind: 'required' };
        if (text.length > 50) return { kind: 'maxlength' };
        return /^[A-Za-z0-9._-]+$/.test(text) ? undefined : { kind: 'code' };
      });
      validate(path.nameEn, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.nameAr, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.branchId, (context) => {
        if (this.resource() !== 'departments' || context.valueOf(path.isCentralized)) {
          return undefined;
        }
        return context.value().trim() ? undefined : { kind: 'required' };
      });
      validate(path.departmentId, ({ value }) =>
        this.resource() === 'divisions' && !value().trim() ? { kind: 'required' } : undefined,
      );
      validate(path.divisionId, ({ value }) =>
        this.resource() === 'positions' && !value().trim() ? { kind: 'required' } : undefined,
      );
      validate(path.jobTitleId, ({ value }) =>
        this.resource() === 'positions' && !value().trim() ? { kind: 'required' } : undefined,
      );
      validate(path.jobLevelId, ({ value }) =>
        this.resource() === 'positions' && !value().trim() ? { kind: 'required' } : undefined,
      );
      validate(path.maxSalary, (context) => {
        if (this.resource() !== 'job-levels') return undefined;
        const min = Number(context.valueOf(path.minSalary).trim());
        const max = Number(context.value().trim());
        if (
          context.valueOf(path.minSalary).trim() &&
          context.value().trim() &&
          Number.isFinite(min) &&
          Number.isFinite(max) &&
          max < min
        ) {
          return { kind: 'salaryRange' };
        }
        return undefined;
      });
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );

  readonly approveForm: FieldTree<ApproveDraft> = form(
    signal<ApproveDraft>({ effectiveDate: '', expiryDate: '' }),
    (path) => {
      metadata(path.effectiveDate, REQUIRED, () => true);
      validate(path.effectiveDate, ({ value }) => {
        const date = value().trim();
        if (!date) return { kind: 'required' };
        return isDateOnly(date) ? undefined : { kind: 'date' };
      });
      validate(path.expiryDate, (context) => {
        const expiry = context.value().trim();
        if (!expiry) return undefined;
        if (!isDateOnly(expiry)) return { kind: 'date' };
        const effective = context.valueOf(path.effectiveDate).trim();
        if (isDateOnly(effective) && expiry < effective) return { kind: 'date' };
        return undefined;
      });
    },
    { submission: { action: () => this.submitDecision(), ignoreValidators: 'none' } },
  );

  readonly rejectForm: FieldTree<RejectDraft> = form(
    signal<RejectDraft>({ reason: '' }),
    (path) => {
      metadata(path.reason, REQUIRED, () => true);
      metadata(path.reason, MAX_LENGTH, () => 2000);
      validate(path.reason, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
    },
    { submission: { action: () => this.submitDecision(), ignoreValidators: 'none' } },
  );

  readonly pending = computed(
    () =>
      this.commandPending() ||
      this.form().submitting() ||
      this.approveForm().submitting() ||
      this.rejectForm().submitting(),
  );
  readonly revision = linkedSignal<OrgDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.entry()?.action !== 'view' && this.form().dirty(),
  );

  constructor() {
    effect(() => {
      const row = this.row();
      const action = this.entry()?.action;
      if (row && (action === 'edit' || action === 'view')) {
        untracked(() => this.form().reset(itemToOrgDraft(row)));
      }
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

  optionsOf(state: { kind: string; data?: readonly OrgLookup[] }, language: string) {
    const items = state.kind === 'ready' && state.data ? state.data : [];
    const isAr = language.startsWith('ar');
    return items.map((item) => ({
      value: String(item.id),
      label: `${item.code} — ${isAr ? item.nameAr : item.nameEn}`,
    }));
  }

  costCenterOptions(language: string) {
    const state = this.costCenters.state();
    const items = state.kind === 'ready' ? state.data : [];
    const isAr = language.startsWith('ar');
    return items.map((item) => ({
      value: item.code,
      label: `${item.code} — ${isAr ? item.nameAr : item.nameEn}`,
    }));
  }

  patch(query: Partial<OrgQuery>): void {
    this.criteria.update((current) => {
      const next = { ...current, ...query };
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }

  allowed(action: Intent, row?: OrgItem | null, actor: Session | null = this.actor()): boolean {
    if (!actor || !orgStructureReadAllowed(actor)) return false;
    if (action === 'view') return true;
    if (actor.tenantReadOnly) return false;
    if (action === 'approve' || action === 'reject') {
      if (this.resource() !== 'job-descriptions' || !row || row.isDeleted) return false;
      const isDraft =
        row.jobDescriptionStatus === 0 ||
        row.jobDescriptionStatus === 'Draft' ||
        row.jobDescriptionStatus === 'draft';
      return isDraft && actor.permissions.includes(orgStructureGrants.approveJobDescriptions);
    }
    if (!actor.permissions.includes(orgStructureGrants[action])) return false;
    return (
      action === 'create' || (!!row && (action === 'restore' ? row.isDeleted : !row.isDeleted))
    );
  }

  open(action: Intent, id: number | null = null): void {
    if (this.entry() || this.pending() || this.drafts.busy() || this.source().kind !== 'ready') {
      return;
    }
    const row = this.source().result?.rows.find((item) => item.id === id);
    if (!this.allowed(action, row) || (action !== 'create' && !row)) return;
    this.reset();
    this.entry.set({ action, id, token: `org:${this.resource()}:${++this.sequence}` });
    if (action === 'approve') {
      const today = new Date().toISOString().slice(0, 10);
      this.approveForm().reset({ effectiveDate: today, expiryDate: '' });
    }
    if (action === 'reject') {
      this.rejectForm().reset({ reason: '' });
    }
  }

  close(consent?: CloseConsent): void {
    if (
      this.pending() ||
      (this.editorOpen() &&
        consent &&
        (consent.identity !== this.entry()?.token || consent.revision !== this.revision()))
    ) {
      return;
    }
    if (this.uncertain()) this.read.refreshInBackground();
    this.reset();
  }

  async lifecycle(): Promise<void> {
    const entry = this.entry();
    const row = this.row();
    if (
      !entry ||
      !row ||
      this.pending() ||
      this.uncertain() ||
      (entry.action !== 'archive' && entry.action !== 'restore') ||
      !this.allowed(entry.action, row)
    ) {
      return;
    }
    this.commandPending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .lifecycle(this.resource(), row)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.entry() === entry) {
        this.complete(entry.action === 'archive' ? 'archived' : 'restored');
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
      (entry.action !== 'create' && entry.action !== 'edit') ||
      !this.allowed(entry.action, row)
    ) {
      return;
    }
    const draft = this.form().value();
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .save(this.resource(), draft, row)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.entry() === entry) this.complete(row ? 'updated' : 'created');
      return;
    } catch (error: unknown) {
      if (this.entry() !== entry) return;
      return mapServerFieldErrors(this.form, this.fail(error).fieldErrors, draft);
    }
  }

  private async submitDecision(): Promise<void> {
    const entry = this.entry();
    const row = this.row();
    if (
      !entry ||
      !row ||
      (entry.action !== 'approve' && entry.action !== 'reject') ||
      !this.allowed(entry.action, row)
    ) {
      return;
    }
    this.error.set('');
    this.commandPending.set(true);
    try {
      if (entry.action === 'approve') {
        const draft = this.approveForm().value();
        await firstValueFrom(
          this.service
            .approveJobDescription(
              row.id,
              draft.effectiveDate.trim(),
              draft.expiryDate.trim() || null,
            )
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        if (this.entry() === entry) this.complete('decision.approved');
      } else {
        const draft = this.rejectForm().value();
        await firstValueFrom(
          this.service
            .rejectJobDescription(row.id, draft.reason)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
        if (this.entry() === entry) this.complete('decision.rejected');
      }
    } catch {
      if (this.entry() === entry) this.error.set('decision.failed');
    } finally {
      this.commandPending.set(false);
    }
  }

  private fail(error: unknown): CommandFailure {
    const failure = error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
    this.uncertain.set(failure.outcome === 'uncertain');
    this.error.set('saveError');
    return failure;
  }

  private complete(key: string): void {
    this.reset();
    this.notices.success('organizationalStructure.' + key, 'hr-org-structure');
    this.read.refreshInBackground();
  }

  private reset(): void {
    this.entry.set(null);
    this.error.set('');
    this.uncertain.set(false);
    this.form().reset({ ...emptyOrgDraft });
  }
}
