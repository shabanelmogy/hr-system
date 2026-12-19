import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  linkedSignal,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthSession, type Session } from '../../../../platform/auth/session.public-api';
import { createScopedRead, UnsavedChanges } from '../../../../shared/data/public-api';
import { FeedbackNotifications } from '../../../../shared/ui/feedback/notifications.public-api';
import type { CloseConsent, CollectionSource } from '../../../../shared/ui/public-api';
import {
  appointmentsReadAllowed,
  canCreateAppointment,
  canDeleteAppointment,
  canEditAppointment,
} from '../policy.public-api';
import { AppointmentService } from '../services/appointment-service';
import {
  appointmentToDraft,
  emptyAppointmentDraft,
  monthAnchor,
  monthRange,
  shiftMonth,
  type Appointment,
  type AppointmentDraft,
} from '../types/appointment';
import { createAppointmentForm } from '../validation/appointment-validation';

type Intent = 'create' | 'edit' | 'view' | 'delete';
type Entry = { action: Intent; row: Appointment | null; token: string };

@Injectable()
export class AppointmentWorkspace {
  private readonly auth = inject(AuthSession);
  private readonly actor = this.auth.readIdentity;
  private readonly service = inject(AppointmentService);
  private readonly notices = inject(FeedbackNotifications);
  private readonly drafts = inject(UnsavedChanges);
  private sequence = 0;

  readonly anchor = linkedSignal<Session | null, Date>({
    source: this.actor,
    computation: () => monthAnchor(new Date()),
  });
  readonly range = computed(() => monthRange(this.anchor()));
  readonly search = linkedSignal<Session | null, string>({
    source: this.actor,
    computation: () => '',
  });
  readonly pageIndex = linkedSignal<string, number>({
    source: () => `${this.range().start}|${this.search()}`,
    computation: () => 0,
  });
  readonly pageSize = signal(10);

  private readonly spec = computed(() => {
    const actor = this.actor();
    return actor ? { actor, range: this.range() } : null;
  });
  readonly read = createScopedRead(
    this.spec,
    ({ actor }) => appointmentsReadAllowed(actor),
    ({ range }) => this.service.list(range),
  );

  readonly filteredRows = computed<readonly Appointment[]>(() => {
    const state = this.read.state();
    if (state.kind !== 'ready') return [];
    const term = this.search().trim().toLocaleLowerCase();
    const sorted = [...state.data].sort((a, b) => a.start.localeCompare(b.start));
    if (!term) return sorted;
    return sorted.filter((row) => row.text.toLocaleLowerCase().includes(term));
  });

  readonly source = computed<CollectionSource<Appointment>>(() => {
    const size = this.pageSize();
    const index = this.pageIndex();
    const query = {
      scopeKey: `appointments:${this.actor()?.companyId ?? ''}:${this.range().start}`,
      criteriaKey: this.search().trim().toLocaleLowerCase(),
      pageIndex: index,
      pageSize: size,
    };
    const state = this.read.state();
    if (state.kind !== 'ready') return { query, kind: state.kind };
    const all = this.filteredRows();
    const start = index * size;
    const rows = all.slice(start, start + size);
    return {
      kind: 'ready',
      query,
      result: {
        query,
        rows,
        total: all.length,
        hasNextPage: start + size < all.length,
      },
    };
  });

  readonly entry = linkedSignal<Session | null, Entry | null>({
    source: this.actor,
    computation: () => null,
  });
  readonly editorOpen = computed(() => {
    const action = this.entry()?.action;
    return action === 'create' || action === 'edit' || action === 'view';
  });
  readonly deleteOpen = computed(() => this.entry()?.action === 'delete');
  readonly commandPending = signal(false);
  readonly error = signal('');
  readonly form = createAppointmentForm({
    submission: { action: () => this.save(), ignoreValidators: 'none' },
  });
  readonly pending = computed(() => this.commandPending() || this.form().submitting());
  readonly revision = linkedSignal<AppointmentDraft, number>({
    source: () => this.form().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly unsaved = computed(
    () => this.editorOpen() && this.entry()?.action !== 'view' && this.form().dirty(),
  );

  readonly canCreate = computed(() => canCreateAppointment(this.actor()));
  readonly canEdit = computed(() => canEditAppointment(this.actor()));
  readonly canDelete = computed(() => canDeleteAppointment(this.actor()));

  constructor() {
    const unregister = this.drafts.register({
      read: () => ({
        identity: this.entry()?.token ?? '',
        revision: this.revision(),
        active: !!this.entry(),
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => {
        this.entry.set(null);
        this.error.set('');
        this.form().reset(emptyAppointmentDraft(this.anchor()));
      },
    });
    inject(DestroyRef).onDestroy(unregister);
    effect(() => {
      this.actor();
      this.error.set('');
    });
  }

  previousMonth(): void {
    this.anchor.set(shiftMonth(this.anchor(), -1));
  }

  nextMonth(): void {
    this.anchor.set(shiftMonth(this.anchor(), 1));
  }

  goToToday(): void {
    this.anchor.set(monthAnchor(new Date()));
  }

  setPage(index: number, size: number): void {
    this.pageSize.set(size);
    this.pageIndex.set(index);
  }

  open(action: Intent, row: Appointment | null = null): void {
    if (action === 'create' && !this.canCreate()) return;
    if (action === 'edit' && !this.canEdit()) return;
    if (action === 'delete' && !this.canDelete()) return;
    this.error.set('');
    this.entry.set({ action, row, token: `appointment-${++this.sequence}` });
    if (action === 'create') {
      this.form().reset(emptyAppointmentDraft(new Date()));
    } else if (row && (action === 'edit' || action === 'view')) {
      this.form().reset(appointmentToDraft(row));
    }
  }

  close(consent?: CloseConsent): void {
    if (this.pending()) return;
    if (consent && this.entry() && consent.identity !== this.entry()?.token) return;
    this.entry.set(null);
    this.error.set('');
  }

  async save(): Promise<void> {
    const current = this.entry();
    if (!current || (current.action !== 'create' && current.action !== 'edit')) return;
    if (current.action === 'create' && !this.canCreate()) return;
    if (current.action === 'edit' && (!this.canEdit() || !current.row)) return;
    this.error.set('');
    this.commandPending.set(true);
    try {
      const draft = this.form().value();
      if (current.action === 'create') {
        await firstValueFrom(this.service.create(draft));
      } else if (current.row) {
        await firstValueFrom(this.service.update(current.row.id, draft));
      }
      this.entry.set(null);
      this.read.refresh();
      this.notices.success('messages.success', 'core');
    } catch {
      this.error.set('appointments.loadErrorDescription');
    } finally {
      this.commandPending.set(false);
    }
  }

  async confirmDelete(): Promise<void> {
    const current = this.entry();
    if (!current || current.action !== 'delete' || !current.row || !this.canDelete()) return;
    this.error.set('');
    this.commandPending.set(true);
    try {
      await firstValueFrom(this.service.delete(current.row.id));
      this.entry.set(null);
      this.read.refresh();
      this.notices.success('messages.success', 'core');
    } catch {
      this.error.set('appointments.loadErrorDescription');
    } finally {
      this.commandPending.set(false);
    }
  }
}
