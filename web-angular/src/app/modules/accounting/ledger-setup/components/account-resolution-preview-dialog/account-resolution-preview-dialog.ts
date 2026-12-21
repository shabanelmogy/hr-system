import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  DateField,
  DialogPanel,
  FeedbackState,
  OptionSelect,
  ReferenceField,
  StatusBadge,
  TextField,
  type ReferenceId,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountLookup,
  AccountResolutionStatus,
  BookItem,
  ResolveAccountPreviewRequest,
  ResolveAccountPreviewResult,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';
import {
  accountDisplayLabel,
  buildBookReferenceSource,
  buildBookSelection,
  buildPurposeOptions,
  customPurposeToken,
  isStandardPurpose,
  todayIsoDate,
} from '../../utils/account-determination-helpers';

@Component({
  selector: 'erp-account-resolution-preview-dialog',
  imports: [
    ActionButton,
    AppIcon,
    DateField,
    DialogPanel,
    FeedbackState,
    OptionSelect,
    ReferenceField,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './account-resolution-preview-dialog.html',
  styleUrl: './account-resolution-preview-dialog.scss',
})
export class AccountResolutionPreviewDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly books = input<readonly BookItem[]>([]);
  readonly accounts = input<readonly AccountLookup[]>([]);
  readonly initialBookId = input<number | null>(null);
  readonly initialPurposeCode = input('CASH');
  readonly pending = input(false);
  readonly result = input<ResolveAccountPreviewResult | null>(null);
  readonly error = input('');
  readonly runPreview = output<ResolveAccountPreviewRequest>();
  readonly closed = output<void>();

  readonly bookId = signal<ReferenceId | null>(null);
  readonly bookSearch = signal('');
  readonly purposeChoice = signal<string>('CASH');
  readonly customPurpose = signal('');
  readonly onDate = signal('');
  readonly touched = signal(false);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly isArabic = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly isCustomPurpose = computed(() => this.purposeChoice() === customPurposeToken);
  readonly purposeOptions = computed(() => buildPurposeOptions(this.copy()));
  readonly bookSource = computed(() =>
    buildBookReferenceSource(
      this.books(),
      this.bookSearch(),
      this.isArabic(),
      'resolve-preview:books',
    ),
  );
  readonly bookSelection = computed(() =>
    buildBookSelection(this.books(), this.bookId(), this.isArabic(), 'resolve-preview:books'),
  );

  readonly bookErrors = computed(() =>
    this.touched() && typeof this.bookId() !== 'number'
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );
  readonly customPurposeErrors = computed(() =>
    this.touched() && this.isCustomPurpose() && !this.customPurpose().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );
  readonly dateErrors = computed(() =>
    this.touched() && !this.onDate().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );

  readonly resolvedAccountLabel = computed(() => {
    const id = this.result()?.accountId;
    return id ? this.accountLabel(id) : '';
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const primaryBook = this.books().find((b) => b.isPrimary && !b.isDeleted) ?? this.books()[0];
      const seedPurpose = this.initialPurposeCode().trim().toUpperCase();
      this.touched.set(false);
      this.bookSearch.set('');
      this.bookId.set(this.initialBookId() ?? primaryBook?.id ?? null);
      if (seedPurpose && isStandardPurpose(seedPurpose)) {
        this.purposeChoice.set(seedPurpose);
        this.customPurpose.set('');
      } else if (seedPurpose) {
        this.purposeChoice.set(customPurposeToken);
        this.customPurpose.set(seedPurpose);
      } else {
        this.purposeChoice.set('CASH');
        this.customPurpose.set('');
      }
      this.onDate.set(todayIsoDate());
    });
  }

  accountLabel(accountId: number): string {
    const found = this.accounts().find((account) => account.id === accountId);
    return found ? accountDisplayLabel(found, this.isArabic()) : `#${accountId}`;
  }

  ruleTypeLabel(ruleType: string): string {
    const ad = this.copy().accountDetermination;
    return ruleType.toLowerCase().includes('profile') ? ad.ruleTypeProfile : ad.ruleTypeMapping;
  }

  statusAccent(status: AccountResolutionStatus): string {
    if (status === 1) return 'var(--success)';
    if (status === 3) return 'var(--destructive)';
    return 'var(--warning)';
  }

  statusHint(status: AccountResolutionStatus): string {
    const ad = this.copy().accountDetermination;
    if (status === 1) return ad.resolveResolvedHint;
    if (status === 3) return ad.resolveAmbiguousHint;
    return ad.resolveMissingHint;
  }

  run(): void {
    this.touched.set(true);
    const bookId = this.bookId();
    const purposeCode = (this.isCustomPurpose() ? this.customPurpose() : this.purposeChoice())
      .trim()
      .toUpperCase();
    const onDate = this.onDate().trim();
    if (typeof bookId !== 'number' || !purposeCode || !onDate) {
      return;
    }
    this.runPreview.emit({ bookId, purposeCode, onDate, contextReferenceId: null });
  }
}
