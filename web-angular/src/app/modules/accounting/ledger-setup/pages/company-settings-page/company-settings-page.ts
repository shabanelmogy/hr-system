import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ActionButton,
  BooleanField,
  FeedbackState,
  OptionSelect,
  PageHeader,
  SurfaceCard,
} from '../../../../../shared/ui/public-api';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { LedgerSetupNav } from '../../components/ledger-setup-nav/ledger-setup-nav';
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

@Component({
  selector: 'erp-company-settings-page',
  imports: [
    ActionButton,
    BooleanField,
    FeedbackState,
    LedgerSetupNav,
    OptionSelect,
    PageHeader,
    SurfaceCard,
    UiTextPipe,
  ],
  templateUrl: './company-settings-page.html',
  styleUrl: './company-settings-page.scss',
})
export class CompanySettingsPage {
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

  readonly functionalCurrencyId = signal('0');
  readonly primaryBookId = signal('0');
  readonly fxGainAccountId = signal('0');
  readonly fxLossAccountId = signal('0');
  readonly unrealizedFxGainAccountId = signal('0');
  readonly unrealizedFxLossAccountId = signal('0');
  readonly retainedEarningsAccountId = signal('0');
  readonly roundingAccountId = signal('0');
  readonly strictImmutableMode = signal(false);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly title = computed(() =>
    this.locale.translate('ledgerSetup.companySettings.title', 'accounting'),
  );
  readonly canView = computed(() => accountingSettingsAllowed(this.actor()));
  readonly canEdit = computed(() =>
    hasAccountingGrant(this.actor(), accountingGrants.editAccountingSettings),
  );

  readonly currencyOptions = computed(() =>
    this.currencies()
      .filter((currency) => !currency.isDeleted)
      .map((currency) => ({
        value: String(currency.id),
        label: `${currency.currencyCode} — ${this.localizedName(currency.nameAr, currency.nameEn)}`,
      })),
  );

  readonly bookOptions = computed(() =>
    this.books()
      .filter((book) => !book.isDeleted && book.isPrimary)
      .map((book) => ({
        value: String(book.id),
        label: `${book.code} — ${this.localizedName(book.nameAr, book.nameEn)}`,
      })),
  );

  readonly accountOptions = computed(() => [
    { value: '0', label: this.copy().companySettings.noneSelected },
    ...this.postingAccounts().map((account) => ({
      value: String(account.id),
      label: `${account.code} — ${this.localizedName(account.nameAr, account.nameEn)}`,
    })),
  ]);

  constructor() {
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('accounting')]);
    if (this.canView()) {
      void this.loadAll();
    } else {
      this.loading.set(false);
    }
  }

  private localizedName(nameAr: string, nameEn: string): string {
    return this.locale.language().toLowerCase().startsWith('ar') ? nameAr : nameEn;
  }

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    this.saveError.set('');
    try {
      const [currenciesPage, booksList, accountsList, settingsResult] = await Promise.all([
        firstValueFrom(
          this.service.currencies({ pageNumber: 1, pageSize: 100, recordStatus: 'active' }),
        ),
        firstValueFrom(this.service.books('active')),
        firstValueFrom(this.service.accountLookup()),
        firstValueFrom(this.service.accountingSettings()).catch((err: unknown) => {
          if (err instanceof HttpErrorResponse && err.status === 404) return null;
          throw err;
        }),
      ]);

      this.currencies.set(currenciesPage.items);
      this.books.set(booksList);
      this.postingAccounts.set(accountsList.filter((item) => item.allowPosting));
      this.applySettings(settingsResult, currenciesPage.items, booksList);
    } catch {
      this.loadError.set(this.copy().companySettings.loadFailed);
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
    if (current) {
      this.functionalCurrencyId.set(String(current.functionalCurrencyId));
      this.primaryBookId.set(String(current.primaryBookId));
      this.fxGainAccountId.set(
        current.fxGainAccountId !== null ? String(current.fxGainAccountId) : '0',
      );
      this.fxLossAccountId.set(
        current.fxLossAccountId !== null ? String(current.fxLossAccountId) : '0',
      );
      this.unrealizedFxGainAccountId.set(
        current.unrealizedFxGainAccountId !== null
          ? String(current.unrealizedFxGainAccountId)
          : '0',
      );
      this.unrealizedFxLossAccountId.set(
        current.unrealizedFxLossAccountId !== null
          ? String(current.unrealizedFxLossAccountId)
          : '0',
      );
      this.retainedEarningsAccountId.set(
        current.retainedEarningsAccountId !== null
          ? String(current.retainedEarningsAccountId)
          : '0',
      );
      this.roundingAccountId.set(
        current.roundingAccountId !== null ? String(current.roundingAccountId) : '0',
      );
      this.strictImmutableMode.set(current.strictImmutableMode);
    } else {
      const firstCurrency = currencies.find((item) => !item.isDeleted);
      const firstPrimaryBook = books.find((item) => !item.isDeleted && item.isPrimary);
      this.functionalCurrencyId.set(firstCurrency ? String(firstCurrency.id) : '0');
      this.primaryBookId.set(firstPrimaryBook ? String(firstPrimaryBook.id) : '0');
      this.fxGainAccountId.set('0');
      this.fxLossAccountId.set('0');
      this.unrealizedFxGainAccountId.set('0');
      this.unrealizedFxLossAccountId.set('0');
      this.retainedEarningsAccountId.set('0');
      this.roundingAccountId.set('0');
      this.strictImmutableMode.set(false);
    }
  }

  private optionalId(value: string): number | null {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  async save(): Promise<void> {
    if (!this.canEdit() || this.saving()) return;
    const functionalCurrencyId = Number(this.functionalCurrencyId());
    const primaryBookId = Number(this.primaryBookId());
    if (functionalCurrencyId <= 0 || primaryBookId <= 0) {
      this.saveError.set(this.copy().companySettings.saveFailed);
      return;
    }

    this.saving.set(true);
    this.saveError.set('');
    try {
      const updated = await firstValueFrom(
        this.service.saveAccountingSettings({
          functionalCurrencyId,
          primaryBookId,
          rowVersion: this.settings()?.rowVersion ?? null,
          fxGainAccountId: this.optionalId(this.fxGainAccountId()),
          fxLossAccountId: this.optionalId(this.fxLossAccountId()),
          unrealizedFxGainAccountId: this.optionalId(this.unrealizedFxGainAccountId()),
          unrealizedFxLossAccountId: this.optionalId(this.unrealizedFxLossAccountId()),
          retainedEarningsAccountId: this.optionalId(this.retainedEarningsAccountId()),
          roundingAccountId: this.optionalId(this.roundingAccountId()),
          strictImmutableMode: this.strictImmutableMode(),
        }),
      );
      this.applySettings(updated, this.currencies(), this.books());
      this.notices.success(this.copy().companySettings.saved);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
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
}
