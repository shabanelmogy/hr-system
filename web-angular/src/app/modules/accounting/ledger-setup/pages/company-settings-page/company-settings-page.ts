import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, linkedSignal, signal } from '@angular/core';
import { form, FormField, metadata, REQUIRED, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CommandFailure, UnsavedChanges } from '../../../../../shared/data/public-api';
import {
  ActionButton,
  AppIcon,
  BooleanField,
  ContentTabs,
  FeedbackState,
  FormContainer,
  FormSection,
  MetricCard,
  PageHeader,
  PopoverPanel,
  ReferenceField,
  ScrollViewport,
  StatusBadge,
  SurfaceCard,
  type ContentTab,
  type ReferenceId,
  type ReferenceOption,
  type ReferenceSelection,
  type ReferenceSource,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  accountingGrants,
  accountingSettingsAllowed,
  hasAccountingGrant,
} from '../../policy.public-api';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type {
  AccountingCompanySettings,
  AccountLookup,
  BookItem,
  Currency,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

interface CompanySettingsDraft {
  functionalCurrencyId: ReferenceId | null;
  primaryBookId: ReferenceId | null;
  fxGainAccountId: ReferenceId | null;
  fxLossAccountId: ReferenceId | null;
  unrealizedFxGainAccountId: ReferenceId | null;
  unrealizedFxLossAccountId: ReferenceId | null;
  retainedEarningsAccountId: ReferenceId | null;
  roundingAccountId: ReferenceId | null;
  strictImmutableMode: boolean;
}

type SettingsTabId = 'core' | 'accounts' | 'governance';

type AccountFieldKey =
  | 'fxGainAccountId'
  | 'fxLossAccountId'
  | 'unrealizedFxGainAccountId'
  | 'unrealizedFxLossAccountId'
  | 'retainedEarningsAccountId'
  | 'roundingAccountId';

const emptyDraft = (): CompanySettingsDraft => ({
  functionalCurrencyId: null,
  primaryBookId: null,
  fxGainAccountId: null,
  fxLossAccountId: null,
  unrealizedFxGainAccountId: null,
  unrealizedFxLossAccountId: null,
  retainedEarningsAccountId: null,
  roundingAccountId: null,
  strictImmutableMode: false,
});

const emptyAccountSearches = (): Record<AccountFieldKey, string> => ({
  fxGainAccountId: '',
  fxLossAccountId: '',
  unrealizedFxGainAccountId: '',
  unrealizedFxLossAccountId: '',
  retainedEarningsAccountId: '',
  roundingAccountId: '',
});

const isPositiveId = (value: ReferenceId | null): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

function extractLoadError(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const body = error.error as Record<string, unknown>;
    const detail = body['detail'];
    if (typeof detail === 'string' && detail.trim()) return detail.trim();
    const message = body['message'];
    if (typeof message === 'string' && message.trim()) return message.trim();
    const title = body['title'];
    if (typeof title === 'string' && title.trim()) return title.trim();
  }
  return fallback;
}

function matchesQuery(search: string, ...values: readonly string[]): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return values.some((value) => value.toLowerCase().includes(needle));
}

function buildSource(
  scopeKey: string,
  search: string,
  options: readonly ReferenceOption[],
): ReferenceSource {
  const query = { scopeKey, search };
  return {
    query,
    kind: 'ready',
    result: { query, hasMore: false, options },
  };
}

@Component({
  selector: 'erp-company-settings-page',
  imports: [
    ActionButton,
    AppIcon,
    BooleanField,
    ContentTabs,
    FeedbackState,
    FormContainer,
    FormField,
    FormSection,
    MetricCard,
    NgTemplateOutlet,
    PageHeader,
    PopoverPanel,
    ReferenceField,
    ScrollViewport,
    StatusBadge,
    SurfaceCard,
    UiTextPipe,
  ],
  templateUrl: './company-settings-page.html',
  styleUrl: './company-settings-page.scss',
})
export class CompanySettingsPage {
  private readonly router = inject(Router);
  private readonly service = inject(LedgerSetupService);
  private readonly auth = inject(AuthSession);
  private readonly locale = inject(LocalizationRuntime);
  private readonly notices = inject(FeedbackNotifications);

  private readonly actor = computed(() => this.auth.readIdentity());

  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly unconfigured = signal(false);

  readonly settings = signal<AccountingCompanySettings | null>(null);
  readonly currencies = signal<readonly Currency[]>([]);
  readonly books = signal<readonly BookItem[]>([]);
  readonly postingAccounts = signal<readonly AccountLookup[]>([]);

  private readonly baseline = signal<CompanySettingsDraft>(emptyDraft());
  readonly draft = signal<CompanySettingsDraft>(emptyDraft());

  readonly selectedTab = signal<SettingsTabId>('core');
  readonly tabs = computed<readonly ContentTab[]>(() => [
    { id: 'core', label: this.copy().companySettings.tabCore },
    { id: 'accounts', label: this.copy().companySettings.tabAccounts },
    { id: 'governance', label: this.copy().companySettings.tabGovernance },
  ]);

  readonly currencySearch = signal('');
  readonly bookSearch = signal('');
  readonly accountSearches = signal<Record<AccountFieldKey, string>>(emptyAccountSearches());

  private readonly revision = linkedSignal<CompanySettingsDraft, number>({
    source: this.draft,
    computation: (_value, previous) => (previous?.value ?? 0) + 1,
  });

  readonly form = form(
    this.draft,
    (path) => {
      metadata(path.functionalCurrencyId, REQUIRED, () => true);
      validate(path.functionalCurrencyId, ({ value }) =>
        isPositiveId(value()) ? undefined : { kind: 'functionalCurrencyRequired' },
      );
      metadata(path.primaryBookId, REQUIRED, () => true);
      validate(path.primaryBookId, ({ value }) =>
        isPositiveId(value()) ? undefined : { kind: 'primaryBookRequired' },
      );
    },
    { submission: { action: () => this.save(), ignoreValidators: 'none' } },
  );

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly title = computed(() =>
    this.locale.translate('ledgerSetup.companySettings.title', 'accounting'),
  );
  readonly canView = computed(() => accountingSettingsAllowed(this.actor()));
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editAccountingSettings),
  );

  readonly messages = computed(() => ({
    functionalCurrencyRequired: this.copy().companySettings.functionalCurrencyRequired,
    primaryBookRequired: this.copy().companySettings.primaryBookRequired,
  }));

  private readonly currencyScope = computed(
    () => `company-settings-currencies:${this.actor()?.companyId ?? 0}`,
  );
  private readonly bookScope = computed(
    () => `company-settings-books:${this.actor()?.companyId ?? 0}`,
  );
  private readonly accountScope = computed(
    () => `company-settings-accounts:${this.actor()?.companyId ?? 0}`,
  );

  private readonly allCurrencyOptions = computed<readonly ReferenceOption[]>(() =>
    this.currencies()
      .filter((currency) => !currency.isDeleted)
      .map((currency) => {
        const primary = this.localizedName(currency.nameAr, currency.nameEn);
        const secondary = this.secondaryName(currency.nameAr, currency.nameEn);
        return {
          value: currency.id,
          label: `${currency.currencyCode} — ${primary}`,
          ...(secondary ? { description: secondary } : {}),
        };
      }),
  );

  private readonly allBookOptions = computed<readonly ReferenceOption[]>(() =>
    this.books()
      .filter((book) => !book.isDeleted && book.isPrimary)
      .map((book) => {
        const primary = this.localizedName(book.nameAr, book.nameEn);
        const secondary = this.secondaryName(book.nameAr, book.nameEn);
        return {
          value: book.id,
          label: `${book.code} — ${primary}`,
          ...(secondary ? { description: secondary } : {}),
        };
      }),
  );

  private readonly allAccountOptions = computed<readonly ReferenceOption[]>(() =>
    this.postingAccounts().map((account) => {
      const primary = this.localizedName(account.nameAr, account.nameEn);
      const secondary = this.secondaryName(account.nameAr, account.nameEn);
      return {
        value: account.id,
        label: `${account.code} — ${primary}`,
        ...(secondary ? { description: secondary } : {}),
      };
    }),
  );

  readonly currencySource = computed<ReferenceSource>(() => {
    const search = this.currencySearch();
    const filtered = this.allCurrencyOptions().filter((opt) =>
      matchesQuery(search, opt.label, opt.description ?? ''),
    );
    return buildSource(this.currencyScope(), search, filtered);
  });

  readonly bookSource = computed<ReferenceSource>(() => {
    const search = this.bookSearch();
    const filtered = this.allBookOptions().filter((opt) =>
      matchesQuery(search, opt.label, opt.description ?? ''),
    );
    return buildSource(this.bookScope(), search, filtered);
  });

  readonly currencySelection = computed<ReferenceSelection | null>(() =>
    this.buildSelection(
      this.currencyScope(),
      this.draft().functionalCurrencyId,
      this.allCurrencyOptions(),
    ),
  );

  readonly bookSelection = computed<ReferenceSelection | null>(() =>
    this.buildSelection(this.bookScope(), this.draft().primaryBookId, this.allBookOptions()),
  );

  readonly selectedCurrencySummary = computed(() => {
    const id = this.draft().functionalCurrencyId;
    return this.allCurrencyOptions().find((opt) => opt.value === id)?.label ?? '—';
  });

  readonly selectedBookSummary = computed(() => {
    const id = this.draft().primaryBookId;
    return this.allBookOptions().find((opt) => opt.value === id)?.label ?? '—';
  });

  readonly linkedAccountsCount = computed(() => {
    const d = this.draft();
    return [
      d.fxGainAccountId,
      d.fxLossAccountId,
      d.unrealizedFxGainAccountId,
      d.unrealizedFxLossAccountId,
      d.retainedEarningsAccountId,
      d.roundingAccountId,
    ].filter(isPositiveId).length;
  });

  readonly lastUpdatedSummary = computed(() => {
    const current = this.settings();
    const raw = current?.updatedOn ?? current?.createdOn;
    if (!raw) return this.copy().companySettings.notSavedYet;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return this.copy().companySettings.notSavedYet;
    return new Intl.DateTimeFormat(this.locale.language().startsWith('ar') ? 'ar' : 'en', {
      dateStyle: 'medium',
    }).format(date);
  });

  constructor() {
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
    const unregister = inject(UnsavedChanges).register({
      read: () => ({
        active: this.canView() && !this.loading() && !this.loadError(),
        identity: 'company-accounting-settings',
        revision: this.revision(),
        unsaved: this.form().dirty(),
        pending: this.saving(),
      }),
      invalidate: () => this.resetDraft(),
    });
    inject(DestroyRef).onDestroy(() => unregister());
    if (this.canView()) {
      void this.loadAll();
    } else {
      this.loading.set(false);
    }
  }

  chooseTab(id: string): void {
    if (id === 'core' || id === 'accounts' || id === 'governance') {
      this.selectedTab.set(id);
    }
  }

  tabLabel(id: string): string {
    return this.tabs().find((tab) => tab.id === id)?.label ?? this.title();
  }

  accountSearchText(key: AccountFieldKey): string {
    return this.accountSearches()[key];
  }

  setAccountSearch(key: AccountFieldKey, search: string): void {
    this.accountSearches.update((current) => ({ ...current, [key]: search }));
  }

  accountSource(key: AccountFieldKey): ReferenceSource {
    const search = this.accountSearches()[key];
    const filtered = this.allAccountOptions().filter((opt) =>
      matchesQuery(search, opt.label, opt.description ?? ''),
    );
    return buildSource(`${this.accountScope()}:${key}`, search, filtered);
  }

  accountSelection(key: AccountFieldKey): ReferenceSelection | null {
    return this.buildSelection(
      `${this.accountScope()}:${key}`,
      this.draft()[key],
      this.allAccountOptions(),
    );
  }

  private buildSelection(
    scopeKey: string,
    value: ReferenceId | null,
    options: readonly ReferenceOption[],
  ): ReferenceSelection | null {
    if (!isPositiveId(value)) return null;
    const match = options.find((opt) => opt.value === value);
    return match ? { scopeKey, value, kind: 'ready', option: match } : null;
  }

  private localizedName(nameAr: string, nameEn: string): string {
    return this.locale.language().toLowerCase().startsWith('ar') ? nameAr : nameEn;
  }

  private secondaryName(nameAr: string, nameEn: string): string {
    const other = this.locale.language().toLowerCase().startsWith('ar') ? nameEn : nameAr;
    const primary = this.localizedName(nameAr, nameEn);
    return other && other !== primary ? other : '';
  }

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    this.saveError.set('');
    try {
      const [currenciesPage, booksList, accountsList, settingsResult] = await Promise.all([
        firstValueFrom(
          this.service.currencies({ pageNumber: 1, pageSize: 100, recordStatus: 'active' }),
        ).catch((err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 403) {
            return {
              items: [],
              metaData: { currentPage: 1, pageSize: 100, totalCount: 0, totalPages: 0 },
            };
          }
          throw err;
        }),
        firstValueFrom(this.service.books('active')).catch((err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 403) return [];
          throw err;
        }),
        firstValueFrom(this.service.accountLookup()).catch((err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 403) return [];
          throw err;
        }),
        firstValueFrom(this.service.accountingSettings()).catch((err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 404) return null;
          throw err;
        }),
      ]);

      this.currencies.set(currenciesPage.items);
      this.books.set(booksList);
      this.postingAccounts.set(accountsList.filter((item) => item.allowPosting));
      this.currencySearch.set('');
      this.bookSearch.set('');
      this.accountSearches.set(emptyAccountSearches());
      this.applySettings(settingsResult, currenciesPage.items, booksList);
    } catch (error: unknown) {
      this.loadError.set(extractLoadError(error, this.copy().companySettings.loadFailed));
    } finally {
      this.loading.set(false);
    }
  }

  private applySettings(
    current: AccountingCompanySettings | null,
    currencies: readonly Currency[],
    books: readonly BookItem[],
  ): void {
    this.settings.set(current);
    this.unconfigured.set(current === null);
    let nextDraft: CompanySettingsDraft;
    if (current) {
      nextDraft = {
        functionalCurrencyId: current.functionalCurrencyId,
        primaryBookId: current.primaryBookId,
        fxGainAccountId: current.fxGainAccountId,
        fxLossAccountId: current.fxLossAccountId,
        unrealizedFxGainAccountId: current.unrealizedFxGainAccountId,
        unrealizedFxLossAccountId: current.unrealizedFxLossAccountId,
        retainedEarningsAccountId: current.retainedEarningsAccountId,
        roundingAccountId: current.roundingAccountId,
        strictImmutableMode: current.strictImmutableMode,
      };
    } else {
      const firstCurrency = currencies.find((item) => !item.isDeleted);
      const firstPrimaryBook = books.find((item) => !item.isDeleted && item.isPrimary);
      nextDraft = {
        ...emptyDraft(),
        functionalCurrencyId: firstCurrency?.id ?? null,
        primaryBookId: firstPrimaryBook?.id ?? null,
      };
    }
    this.baseline.set(nextDraft);
    this.form().reset(nextDraft);
  }

  resetDraft(): void {
    this.saveError.set('');
    this.currencySearch.set('');
    this.bookSearch.set('');
    this.accountSearches.set(emptyAccountSearches());
    this.form().reset(this.baseline());
  }

  private optionalId(value: ReferenceId | null): number | null {
    return isPositiveId(value) ? value : null;
  }

  private async save(): Promise<void> {
    if (!this.canEdit() || this.saving()) return;
    const current = this.draft();
    if (!isPositiveId(current.functionalCurrencyId) || !isPositiveId(current.primaryBookId)) {
      return;
    }

    this.saving.set(true);
    this.saveError.set('');
    try {
      const updated = await firstValueFrom(
        this.service.saveAccountingSettings({
          functionalCurrencyId: current.functionalCurrencyId,
          primaryBookId: current.primaryBookId,
          rowVersion: this.settings()?.rowVersion ?? null,
          fxGainAccountId: this.optionalId(current.fxGainAccountId),
          fxLossAccountId: this.optionalId(current.fxLossAccountId),
          unrealizedFxGainAccountId: this.optionalId(current.unrealizedFxGainAccountId),
          unrealizedFxLossAccountId: this.optionalId(current.unrealizedFxLossAccountId),
          retainedEarningsAccountId: this.optionalId(current.retainedEarningsAccountId),
          roundingAccountId: this.optionalId(current.roundingAccountId),
          strictImmutableMode: current.strictImmutableMode,
        }),
      );
      this.applySettings(updated, this.currencies(), this.books());
      this.notices.success(this.copy().companySettings.saved);
    } catch (error: unknown) {
      if (
        (error instanceof CommandFailure && error.status === 409) ||
        (error instanceof HttpErrorResponse && error.status === 409)
      ) {
        await this.loadAll();
        this.saveError.set(this.copy().companySettings.conflictReloaded);
        this.notices.failure(this.copy().companySettings.conflictReloaded);
        return;
      }
      const message = this.copy().companySettings.saveFailed;
      this.saveError.set(message);
      this.notices.failure(message);
    } finally {
      this.saving.set(false);
    }
  }

  back(): void {
    void this.router.navigateByUrl('/finance/ledger-setup');
  }
}
