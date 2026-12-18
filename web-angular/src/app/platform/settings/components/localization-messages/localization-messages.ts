import {
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, REQUIRED, metadata, validate } from '@angular/forms/signals';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { createScopedRead, UnsavedChanges } from '../../../../shared/data/public-api';
import {
  ActionButton,
  createLocalCollection,
  DialogPanel,
  FeedbackNotifications,
  FormCloseGuard,
  FormContainer,
  MyDataGrid,
  TextField,
  type CloseConsent,
  type CollectionColumn,
  type CollectionSearchChange,
  type GridRowAction,
} from '../../../../shared/ui/public-api';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { CompanySettingsService } from '../../services/company-settings-service';
import { companySettingAllowed } from '../../settings-access';

interface MessageRow {
  key: string;
  value: string;
}

@Component({
  selector: 'erp-localization-messages',
  imports: [
    ActionButton,
    DialogPanel,
    FormCloseGuard,
    FormContainer,
    FormField,
    MyDataGrid,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './localization-messages.html',
  styleUrl: './localization-messages.scss',
})
export class LocalizationMessages {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly api = inject(CompanySettingsService);
  readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly lifetime = new AbortController();
  readonly guard = viewChild.required(FormCloseGuard);
  readonly scope = computed(() => {
    const actor = this.actor();
    return actor ? { actor, language: this.locale.language() === 'ar' ? 'ar-EG' : 'en-US' } : null;
  });
  readonly read = createScopedRead(
    this.scope,
    ({ actor }) => companySettingAllowed(actor, 'Localizations:View'),
    ({ language }) => this.api.messages(language),
  );
  readonly search = linkedSignal({ source: this.scope, computation: () => '' });
  readonly active = linkedSignal<ReturnType<typeof this.scope>, MessageRow | null>({
    source: this.scope,
    computation: () => null,
  });
  readonly rows = computed(() => {
    const result = this.read.state();
    const search = this.search().trim().toLocaleLowerCase();
    return result.kind === 'ready'
      ? result.data.filter(
          (row) =>
            !search ||
            row.key.toLocaleLowerCase().includes(search) ||
            row.value.toLocaleLowerCase().includes(search),
        )
      : [];
  });
  readonly pageSizes = [10, 20, 30] as const;
  readonly id = (row: MessageRow) => row.key;
  readonly collection = createLocalCollection({
    rows: this.rows,
    scopeKey: () => this.scope()?.language ?? '',
    pageSizes: this.pageSizes,
    sortValues: { key: this.id, value: (row) => row.value },
  });
  readonly source = computed(() => {
    const source = this.collection.source();
    const kind = this.read.state().kind;
    return kind === 'ready' ? source : { kind, query: source.query };
  });
  readonly columns = computed<readonly CollectionColumn<MessageRow>[]>(() => [
    {
      key: 'key',
      header: this.locale.translate('general.key'),
      value: this.id,
      sortField: 'key',
      minWidth: 180,
      flex: 1,
    },
    {
      key: 'value',
      header: this.locale.translate('general.value'),
      value: (row) => row.value,
      sortField: 'value',
      minWidth: 200,
      flex: 2,
    },
  ]);
  readonly writable = computed(() =>
    companySettingAllowed(this.actor(), 'Localizations:Edit', true),
  );
  readonly actions = computed<((row: MessageRow) => readonly GridRowAction[]) | null>(() =>
    this.writable()
      ? () => [{ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' }]
      : null,
  );
  readonly form = form(
    signal({ value: '' }),
    (path) => {
      metadata(path.value, REQUIRED, () => true);
      validate(path.value, ({ value }) => (value().trim() ? undefined : { kind: 'required' }));
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );
  readonly pending = computed(() => this.form().submitting());
  readonly error = signal(false);
  readonly uncertain = signal(false);
  readonly identity = computed(() => 'localization-message:' + (this.active()?.key ?? ''));
  readonly revision = linkedSignal<string, number>({
    source: () => this.form.value().value(),
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });

  constructor() {
    void this.locale.loadNamespace('platform-advanced-tools');
    const unregister = inject(UnsavedChanges).register({
      read: () => ({
        active: this.active() !== null,
        identity: this.identity(),
        revision: this.revision(),
        unsaved: this.form().dirty(),
        pending: this.pending(),
      }),
      invalidate: () => this.active.set(null),
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.search.set(change.value.slice(0, 160));
  }

  edit(key: string): void {
    if (!this.writable() || this.active() || this.pending()) return;
    const row = this.rows().find((row) => row.key === key);
    if (!row) return;
    this.error.set(false);
    this.uncertain.set(false);
    this.active.set(row);
    this.form().reset({ value: row.value });
  }

  close(consent: CloseConsent): void {
    if (
      this.pending() ||
      consent.identity !== this.identity() ||
      consent.revision !== this.revision()
    )
      return;
    if (this.uncertain()) this.read.refresh();
    this.active.set(null);
  }

  private async save(): Promise<void> {
    const row = this.active();
    const scope = this.scope();
    if (!row || !scope || !this.writable() || this.uncertain()) return;
    this.error.set(false);
    try {
      await firstValueFrom(
        this.api
          .saveMessage(scope.language, row.key, this.form.value().value())
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.scope() !== scope) return;
      this.active.set(null);
      this.notices.success('localizationApi.localizationUpdated', 'platform-advanced-tools');
      this.read.refresh();
    } catch {
      if (this.scope() !== scope || this.lifetime.signal.aborted) return;
      this.error.set(true);
      this.uncertain.set(true);
    }
  }
}
