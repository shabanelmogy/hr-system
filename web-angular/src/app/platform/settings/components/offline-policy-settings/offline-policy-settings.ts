import { Component, computed, DestroyRef, inject, linkedSignal, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead, UnsavedChanges } from '../../../../shared/data/public-api';
import {
  ActionButton,
  ConfirmationDialog,
  FeedbackNotifications,
  FeedbackState,
  FormContainer,
  OptionSelect,
  ScrollViewport,
} from '../../../../shared/ui/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import {
  CompanySettingsService,
  type OfflineMode,
  type OfflinePolicy,
} from '../../services/company-settings-service';
import { companySettingAllowed } from '../../settings-access';

const names: Record<OfflineMode, string> = {
  'online-only': 'onlineOnly',
  'offline-read': 'offlineRead',
  'offline-draft': 'offlineDraft',
  'offline-command': 'offlineCommand',
};
const supported: Readonly<Record<string, { label: string; modes: readonly OfflineMode[] }>> = {
  'countries.read': { label: 'countriesRead', modes: ['online-only', 'offline-read'] },
  'workforce-plan.update-draft': {
    label: 'workforcePlanUpdateDraft',
    modes: ['online-only', 'offline-draft', 'offline-command'],
  },
};

@Component({
  selector: 'erp-offline-policy-settings',
  imports: [
    ActionButton,
    ConfirmationDialog,
    FeedbackState,
    FormContainer,
    OptionSelect,
    ScrollViewport,
    UiTextPipe,
  ],
  templateUrl: './offline-policy-settings.html',
})
export class OfflinePolicySettings {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly api = inject(CompanySettingsService);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly lifetime = new AbortController();
  readonly read = createScopedRead(
    this.actor,
    (actor) => companySettingAllowed(actor, 'OfflineOperations:View'),
    (actor) => this.api.offline(actor),
  );
  readonly policy = computed(() => {
    const state = this.read.state();
    return state.kind === 'ready' ? state.data : null;
  });
  readonly modes = linkedSignal<
    OfflinePolicy | null,
    { modes: Readonly<Record<string, OfflineMode>> }
  >({
    source: this.policy,
    computation: (policy) => ({ modes: policy?.modes ?? {} }),
  });
  readonly form = form(this.modes, {
    submission: { action: () => this.save(), ignoreValidators: 'none' },
  });
  readonly pending = signal(false);
  readonly error = signal('');
  readonly needsReload = signal(false);
  readonly confirming = signal(false);
  readonly authorized = computed(() =>
    companySettingAllowed(this.actor(), 'OfflineOperations:Edit', true),
  );
  readonly compatible = computed(() => {
    const policy = this.policy();
    return (
      !!policy &&
      Object.entries(supported).every(
        ([id, entry]) =>
          policy.capabilities.some((capability) => capability.id === id) &&
          entry.modes.some((mode) => mode === policy.modes[id]),
      )
    );
  });
  readonly dirty = computed(
    () => JSON.stringify(this.modes().modes) !== JSON.stringify(this.policy()?.modes ?? {}),
  );
  private readonly revision = linkedSignal<ReturnType<typeof this.modes>, number>({
    source: this.modes,
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });

  constructor() {
    void this.locale.loadNamespace('platform-auth');
    const unregister = inject(UnsavedChanges).register({
      read: () => ({
        active: this.policy() !== null,
        identity: 'offline-policy',
        revision: this.revision(),
        unsaved: this.dirty(),
        pending: this.pending(),
      }),
      invalidate: () => {
        this.confirming.set(false);
        this.modes.set({ modes: {} });
      },
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  label(id: string): string {
    const key = supported[id]?.label;
    return key ? this.text('capabilities.' + key) : id;
  }

  options(id: string): readonly { value: OfflineMode; label: string }[] {
    const capability = this.policy()?.capabilities.find((row) => row.id === id);
    const modes = supported[id]?.modes ?? [];
    const values = capability?.supportedModes.filter((mode) => modes.includes(mode)) ?? [];
    const current = this.modes().modes[id];
    if (current && !values.includes(current)) values.push(current);
    return values.map((value) => ({ value, label: this.text('modes.' + names[value]) }));
  }

  editable(id: string): boolean {
    return (
      !!supported[id] &&
      this.authorized() &&
      this.compatible() &&
      !this.pending() &&
      !this.needsReload()
    );
  }

  change(id: string, value: string): void {
    const mode = supported[id]?.modes.find((mode) => mode === value);
    if (mode && this.editable(id) && this.options(id).some((item) => item.value === mode))
      this.modes.update((draft) => ({ modes: { ...draft.modes, [id]: mode } }));
  }

  text(key: string): string {
    return this.locale.translate('offlineOperations.' + key, 'platform-auth');
  }

  reload(): void {
    this.needsReload.set(false);
    this.error.set('');
    this.read.refresh();
  }

  async save(reset = false): Promise<void> {
    const actor = this.actor();
    const policy = this.policy();
    if (
      !actor ||
      !policy ||
      !this.authorized() ||
      this.pending() ||
      this.needsReload() ||
      (!reset && (!this.compatible() || !this.dirty()))
    )
      return;
    if (reset && !policy.capabilities.every((row) => row.supportedModes.includes('online-only')))
      return;
    this.confirming.set(false);
    this.pending.set(true);
    this.error.set('');
    const modes = reset
      ? Object.fromEntries(policy.capabilities.map((row) => [row.id, 'online-only' as const]))
      : this.modes().modes;
    try {
      const result = await firstValueFrom(
        this.api
          .saveOffline(actor, modes, policy.rowVersion)
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.actor() !== actor) return;
      this.modes.set({ modes: result.modes });
      this.notices.success('offlineOperations.saveSuccess', 'platform-auth');
      this.read.refresh();
    } catch (error: unknown) {
      if (this.actor() !== actor || this.lifetime.signal.aborted) return;
      if (error instanceof HttpErrorResponse && error.status === 409) {
        this.read.refresh();
        this.error.set('conflictReloaded');
      } else {
        this.error.set('saveFailed');
        this.needsReload.set(
          !(error instanceof HttpErrorResponse) || error.status === 0 || error.status >= 500,
        );
      }
    } finally {
      this.pending.set(false);
    }
  }
}
