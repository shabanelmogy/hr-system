import { Component, computed, DestroyRef, inject, linkedSignal, signal } from '@angular/core';
import { form, FormField, REQUIRED, metadata, validate } from '@angular/forms/signals';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AuthSession } from '../../../auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { createScopedRead, UnsavedChanges } from '../../../../shared/data/public-api';
import {
  FeedbackNotifications,
  FeedbackState,
  FormContainer,
  MultiReferenceField,
  ReferenceField,
  ScrollViewport,
  type ReferenceSource,
} from '../../../../shared/ui/public-api';
import {
  CompanySettingsService,
  type Geography,
  type GeographyDraft,
} from '../../services/company-settings-service';
import { companySettingAllowed } from '../../settings-access';

@Component({
  selector: 'erp-company-geography-settings',
  imports: [
    FeedbackState,
    FormContainer,
    FormField,
    MultiReferenceField,
    ReferenceField,
    ScrollViewport,
    UiTextPipe,
  ],
  templateUrl: './company-geography-settings.html',
})
export class CompanyGeographySettings {
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly service = inject(CompanySettingsService);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);
  private readonly lifetime = new AbortController();
  readonly read = createScopedRead(
    this.actor,
    (actor) => companySettingAllowed(actor, 'CompanyGeographicScope:View'),
    (actor) => this.service.geography(actor),
  );
  private readonly current = computed(() => {
    const read = this.read.state();
    return read.kind === 'ready' ? read.data : null;
  });
  private readonly draft = linkedSignal<Geography | null, GeographyDraft>({
    source: this.current,
    computation: (current) => ({
      countryIds: current?.countries.filter((row) => row.isSelected).map((row) => row.id) ?? [],
      defaultCountryId: current?.defaultCountryId ?? 0,
      registrationCountryId: current?.registrationCountryId ?? 0,
    }),
  });
  readonly form = form(
    this.draft,
    (path) => {
      metadata(path.countryIds, REQUIRED, () => true);
      validate(path.countryIds, ({ value }) => {
        const ids = value();
        if (!ids.length) return { kind: 'countriesRequired' };
        if (ids.length > 100) return { kind: 'countryLimit' };
        if (new Set(ids).size !== ids.length) return { kind: 'countriesUnique' };
        return undefined;
      });
      metadata(path.defaultCountryId, REQUIRED, () => true);
      metadata(path.registrationCountryId, REQUIRED, () => true);
      validate(path.defaultCountryId, (ctx) =>
        !ctx.value()
          ? { kind: 'defaultRequired' }
          : ctx.valueOf(path.countryIds).includes(ctx.value())
            ? undefined
            : { kind: 'defaultMustBeSelected' },
      );
      validate(path.registrationCountryId, (ctx) =>
        !ctx.value()
          ? { kind: 'registrationRequired' }
          : ctx.valueOf(path.countryIds).includes(ctx.value())
            ? undefined
            : { kind: 'registrationMustBeSelected' },
      );
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );
  readonly writable = computed(() =>
    companySettingAllowed(this.actor(), 'CompanyGeographicScope:Edit', true),
  );
  readonly pending = computed(() => this.form().submitting());
  readonly failure = signal(false);
  private readonly revision = linkedSignal<GeographyDraft, number>({
    source: this.draft,
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });
  readonly options = computed(() =>
    (this.current()?.countries ?? []).map((row) => ({
      value: row.id,
      label: this.locale.language() === 'ar' ? row.nameAr : row.nameEn,
    })),
  );
  readonly selected = computed<ReferenceSource>(() => {
    const ids = this.draft().countryIds;
    const query = { scopeKey: 'company-geography:' + (this.actor()?.companyId ?? ''), search: '' };
    return {
      query,
      kind: 'ready',
      result: {
        query,
        hasMore: false,
        options: this.options().filter((option) => ids.includes(option.value)),
      },
    };
  });
  readonly messages = computed(() =>
    Object.fromEntries(
      [
        'countriesRequired',
        'countryLimit',
        'countriesUnique',
        'defaultRequired',
        'defaultMustBeSelected',
        'registrationRequired',
        'registrationMustBeSelected',
      ].map((key) => [key, this.text('validation.' + key)]),
    ),
  );

  constructor() {
    void this.locale.loadNamespace('platform-company-geography');
    const unregister = inject(UnsavedChanges).register({
      read: () => ({
        active: !!this.current(),
        identity: 'company-geography',
        revision: this.revision(),
        unsaved: this.form().dirty(),
        pending: this.pending(),
      }),
      invalidate: () =>
        this.form().reset({ countryIds: [], defaultCountryId: 0, registrationCountryId: 0 }),
    });
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.lifetime.abort();
    });
  }

  changed(): void {
    const ids = this.draft().countryIds;
    for (const field of [this.form.defaultCountryId(), this.form.registrationCountryId()]) {
      if (!ids.includes(field.value())) field.value.set(0);
    }
  }

  text(key: string): string {
    return this.locale.translate('companyGeographicScope.' + key, 'platform-company-geography');
  }

  private async save(): Promise<void> {
    const actor = this.actor();
    if (!actor || !this.current() || !this.writable() || !this.form().dirty()) return;
    this.failure.set(false);
    try {
      const result = await firstValueFrom(
        this.service
          .saveGeography(actor, this.draft())
          .pipe(takeUntil(fromEvent(this.lifetime.signal, 'abort'))),
      );
      if (this.actor() !== actor) return;
      this.form().reset({
        countryIds: result.countries.filter((row) => row.isSelected).map((row) => row.id),
        defaultCountryId: result.defaultCountryId ?? 0,
        registrationCountryId: result.registrationCountryId ?? 0,
      });
      this.notices.success('companyGeographicScope.saved', 'platform-company-geography');
      this.read.refresh();
    } catch {
      if (this.actor() === actor && !this.lifetime.signal.aborted) this.failure.set(true);
    }
  }
}
