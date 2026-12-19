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
  mapServerFieldErrors,
  type CloseConsent,
  type CollectionSource,
} from '../../../../shared/ui/public-api';
import { attendanceDevicesAllowed, attendanceGrants } from '../policy.public-api';
import { AttendanceDeviceService } from '../services/attendance-device-service';
import {
  deviceToDraft,
  emptyAgentDraft,
  emptyCredentialsDraft,
  emptyDeviceDraft,
  initialDeviceQuery,
  type AgentDraft,
  type AttendanceDevice,
  type AttendanceDeviceDraft,
  type AttendanceDeviceQuery,
  type CreatedAttendanceAgent,
  type CredentialsDraft,
} from '../types/attendance-device';

type Intent = 'create' | 'edit' | 'view' | 'credentials' | 'agent' | 'enable' | 'disable';
type Entry = { action: Intent; row: AttendanceDevice | null; token: string };

@Injectable()
export class AttendanceDevicesWorkspace {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(AttendanceDeviceService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private readonly lifetime = new AbortController();
  private sequence = 0;

  readonly criteria = linkedSignal<Session | null, AttendanceDeviceQuery>({
    source: this.actor,
    computation: () => initialDeviceQuery,
  });

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.actor();
      return actor ? { actor, query: this.criteria() } : null;
    }),
    ({ actor }) => attendanceDevicesAllowed(actor),
    ({ query }) => this.service.devices(query),
  );

  readonly providers = createScopedRead(
    this.actor,
    (actor) => attendanceDevicesAllowed(actor),
    () => this.service.providers(),
  );
  readonly branches = createScopedRead(
    this.actor,
    (actor) => attendanceDevicesAllowed(actor),
    () => this.service.branches(),
  );
  readonly agents = createScopedRead(
    this.actor,
    (actor) => attendanceDevicesAllowed(actor),
    () => this.service.agents(),
  );

  readonly source = computed<CollectionSource<AttendanceDevice>>(() => {
    const criteria = this.criteria();
    const query = {
      scopeKey: `attendance-devices:${this.actor()?.companyId ?? ''}`,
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

  readonly entry = linkedSignal<Session | null, Entry | null>({
    source: this.actor,
    computation: () => null,
  });
  readonly createdAgent = signal<CreatedAttendanceAgent | null>(null);
  readonly commandPending = signal(false);
  readonly error = signal('');

  readonly editorOpen = computed(() => {
    const action = this.entry()?.action;
    return action === 'create' || action === 'edit' || action === 'view';
  });
  readonly credentialsOpen = computed(() => this.entry()?.action === 'credentials');
  readonly agentOpen = computed(() => this.entry()?.action === 'agent');
  readonly statusAction = computed<'enable' | 'disable' | null>(() => {
    const action = this.entry()?.action;
    return action === 'enable' || action === 'disable' ? action : null;
  });

  readonly form: FieldTree<AttendanceDeviceDraft> = form(
    signal<AttendanceDeviceDraft>({ ...emptyDeviceDraft }),
    (path) => {
      metadata(path.name, REQUIRED, () => true);
      metadata(path.name, MAX_LENGTH, () => 200);
      metadata(path.host, REQUIRED, () => true);
      metadata(path.host, MAX_LENGTH, () => 255);
      metadata(path.timeZoneId, REQUIRED, () => true);
      metadata(path.timeZoneId, MAX_LENGTH, () => 128);
      validate(path.name, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.providerId, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.host, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.timeZoneId, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
      validate(path.port, ({ value }) => {
        const port = Number(value().trim());
        return Number.isInteger(port) && port >= 1 && port <= 65535
          ? undefined
          : { kind: 'portRange' };
      });
    },
    { submission: { action: () => this.saveDevice(), ignoreValidators: 'none' } },
  );

  readonly credentialsForm: FieldTree<CredentialsDraft> = form(
    signal<CredentialsDraft>({ ...emptyCredentialsDraft }),
    () => undefined,
    { submission: { action: () => this.saveCredentials(), ignoreValidators: 'none' } },
  );

  readonly agentForm: FieldTree<AgentDraft> = form(
    signal<AgentDraft>({ ...emptyAgentDraft }),
    (path) => {
      metadata(path.name, REQUIRED, () => true);
      metadata(path.name, MAX_LENGTH, () => 150);
      validate(path.name, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
    },
    { submission: { action: () => this.submitAgent(), ignoreValidators: 'none' } },
  );

  readonly pending = computed(
    () =>
      this.commandPending() ||
      this.form().submitting() ||
      this.credentialsForm().submitting() ||
      this.agentForm().submitting(),
  );
  readonly revision = linkedSignal<AttendanceDeviceDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.entry()?.action !== 'view' && this.form().dirty(),
  );

  constructor() {
    effect(() => {
      const result = this.read.state();
      if (result.kind !== 'ready') return;
      const last = Math.max(1, result.data.metaData.totalPages);
      if (this.criteria().pageNumber > last) this.patch({ pageNumber: last });
    });
    effect(() => {
      const current = this.entry();
      if (current?.row && (current.action === 'edit' || current.action === 'view')) {
        untracked(() => this.form().reset(deviceToDraft(current.row!)));
      }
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

  can(grant: keyof typeof attendanceGrants, actor: Session | null = this.actor()): boolean {
    if (!actor || !attendanceDevicesAllowed(actor)) return false;
    if (grant === 'view' || grant === 'viewRaw') {
      return actor.permissions.includes(attendanceGrants[grant]);
    }
    return !actor.tenantReadOnly && actor.permissions.includes(attendanceGrants[grant]);
  }

  patch(query: Partial<AttendanceDeviceQuery>): void {
    this.criteria.update((current) => {
      const next = { ...current, ...query };
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }

  open(action: Intent, row: AttendanceDevice | null = null): void {
    if (this.entry() || this.pending() || this.drafts.busy()) return;
    if (action === 'create' && !this.can('create')) return;
    if (action === 'edit' && (!this.can('edit') || !row)) return;
    if (action === 'credentials' && (!this.can('editCredentials') || !row)) return;
    if (action === 'agent' && !this.can('createAgents')) return;
    if ((action === 'enable' || action === 'disable') && (!this.can('setStatus') || !row)) return;
    this.reset();
    this.entry.set({ action, row, token: `att-device:${++this.sequence}` });
    if (action === 'create') {
      this.form().reset({ ...emptyDeviceDraft });
    } else if (row && (action === 'edit' || action === 'view')) {
      this.form().reset(deviceToDraft(row));
    } else if (action === 'credentials') {
      this.credentialsForm().reset({ ...emptyCredentialsDraft });
    } else if (action === 'agent') {
      this.agentForm().reset({ ...emptyAgentDraft });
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
    this.reset();
  }

  dismissCreatedAgent(): void {
    this.createdAgent.set(null);
    this.reset();
  }

  async toggleStatus(): Promise<void> {
    const current = this.entry();
    if (
      !current ||
      !current.row ||
      (current.action !== 'enable' && current.action !== 'disable') ||
      !this.can('setStatus')
    ) {
      return;
    }
    const enable = current.action === 'enable';
    this.commandPending.set(true);
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .setEnabled(current.row.id, enable, current.row.rowVersion)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.reset();
      this.notices.success(
        enable ? 'attendanceDevices.deviceEnabled' : 'attendanceDevices.deviceDisabled',
        'hr-attendance',
      );
      this.read.refreshInBackground();
    } catch {
      this.error.set('attendanceDevices.connectionFailed');
    } finally {
      this.commandPending.set(false);
    }
  }

  async testConnection(row: AttendanceDevice): Promise<void> {
    if (!this.can('test') || this.pending()) return;
    this.commandPending.set(true);
    try {
      await firstValueFrom(
        this.service.testDevice(row.id).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('attendanceDevices.connectionTestQueued', 'hr-attendance');
    } catch {
      this.notices.failure('attendanceDevices.connectionFailed', 'hr-attendance');
    } finally {
      this.commandPending.set(false);
    }
  }

  async pullUsers(row: AttendanceDevice): Promise<void> {
    if (!this.can('pullUsers') || this.pending()) return;
    this.commandPending.set(true);
    try {
      await firstValueFrom(
        this.service.pullUsers(row.id).pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('attendanceDevices.userPullQueued', 'hr-attendance');
    } catch {
      this.notices.failure('attendanceDevices.connectionFailed', 'hr-attendance');
    } finally {
      this.commandPending.set(false);
    }
  }

  async pullAttendance(row: AttendanceDevice): Promise<void> {
    if (!this.can('pullAttendance') || this.pending()) return;
    this.commandPending.set(true);
    try {
      await firstValueFrom(
        this.service
          .pullAttendance(row.id)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.notices.success('attendanceDevices.attendancePullQueued', 'hr-attendance');
    } catch {
      this.notices.failure('attendanceDevices.connectionFailed', 'hr-attendance');
    } finally {
      this.commandPending.set(false);
    }
  }

  private async saveDevice() {
    const current = this.entry();
    if (!current || (current.action !== 'create' && current.action !== 'edit')) return;
    const draft = this.form().value();
    this.error.set('');
    try {
      if (current.action === 'create') {
        await firstValueFrom(
          this.service
            .createDevice(draft)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      } else if (current.row) {
        await firstValueFrom(
          this.service
            .updateDevice(current.row.id, draft, current.row.rowVersion)
            .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
        );
      }
      this.reset();
      this.notices.success('attendanceDevices.saved', 'hr-attendance');
      this.read.refreshInBackground();
      return;
    } catch (error: unknown) {
      const failure =
        error instanceof CommandFailure ? error : new CommandFailure('uncertain', null);
      this.error.set('attendanceDevices.connectionFailed');
      return mapServerFieldErrors(this.form, failure.fieldErrors, draft);
    }
  }

  private async saveCredentials(): Promise<void> {
    const current = this.entry();
    if (!current || current.action !== 'credentials' || !current.row) return;
    this.error.set('');
    try {
      await firstValueFrom(
        this.service
          .updateCredentials(current.row.id, this.credentialsForm().value())
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.reset();
      this.notices.success('attendanceDevices.credentialsSaved', 'hr-attendance');
      this.read.refreshInBackground();
    } catch {
      this.error.set('attendanceDevices.connectionFailed');
    }
  }

  private async submitAgent(): Promise<void> {
    const current = this.entry();
    if (!current || current.action !== 'agent') return;
    this.error.set('');
    try {
      const created = await firstValueFrom(
        this.service
          .createAgent(this.agentForm().value().name)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      this.createdAgent.set(created);
      this.agents.refreshInBackground();
    } catch {
      this.error.set('attendanceDevices.connectionFailed');
    }
  }

  private reset(): void {
    this.entry.set(null);
    this.error.set('');
    this.createdAgent.set(null);
    this.form().reset({ ...emptyDeviceDraft });
    this.credentialsForm().reset({ ...emptyCredentialsDraft });
    this.agentForm().reset({ ...emptyAgentDraft });
  }
}
