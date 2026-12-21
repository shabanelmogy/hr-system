import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  DateField,
  DialogPanel,
  OptionSelect,
  ReferenceField,
  StatusBadge,
  TextField,
  type ReferenceId,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountLookup,
  AccountMappingItem,
  AccountMappingMutation,
  BookItem,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';
import {
  buildAccountSelection,
  buildBookReferenceSource,
  buildBookSelection,
  buildPostingAccountReferenceSource,
  buildPurposeOptions,
  customPurposeToken,
  isStandardPurpose,
  postingAccountErrors,
  todayIsoDate,
} from '../../utils/account-determination-helpers';

@Component({
  selector: 'erp-account-mapping-editor',
  imports: [
    ActionButton,
    AppIcon,
    DateField,
    DialogPanel,
    OptionSelect,
    ReferenceField,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './account-mapping-editor.html',
  styleUrl: './account-mapping-editor.scss',
})
export class AccountMappingEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<AccountMappingItem | null>(null);
  readonly books = input<readonly BookItem[]>([]);
  readonly accounts = input<readonly AccountLookup[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<AccountMappingMutation>();
  readonly closed = output<void>();

  readonly bookId = signal<ReferenceId | null>(null);
  readonly bookSearch = signal('');
  readonly purposeChoice = signal<string>('CASH');
  readonly customPurpose = signal('');
  readonly accountId = signal<ReferenceId | null>(null);
  readonly accountSearch = signal('');
  readonly effectiveFrom = signal('');
  readonly effectiveTo = signal('');
  readonly touched = signal(false);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly isArabic = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly isCustomPurpose = computed(() => this.purposeChoice() === customPurposeToken);
  readonly effectivePurposeCode = computed(() =>
    (this.isCustomPurpose() ? this.customPurpose() : this.purposeChoice()).trim().toUpperCase(),
  );

  readonly title = computed(() => {
    const ad = this.copy().accountDetermination;
    return this.mode() === 'add'
      ? ad.addMapping
      : this.mode() === 'edit'
        ? ad.editMapping
        : ad.viewMapping;
  });

  readonly purposeOptions = computed(() => buildPurposeOptions(this.copy()));
  readonly bookSource = computed(() =>
    buildBookReferenceSource(
      this.books(),
      this.bookSearch(),
      this.isArabic(),
      'account-mapping:books',
    ),
  );
  readonly bookSelection = computed(() =>
    buildBookSelection(this.books(), this.bookId(), this.isArabic(), 'account-mapping:books'),
  );
  readonly accountSource = computed(() =>
    buildPostingAccountReferenceSource(
      this.accounts(),
      this.accountSearch(),
      this.isArabic(),
      'account-mapping:accounts',
    ),
  );
  readonly accountSelection = computed(() =>
    buildAccountSelection(
      this.accounts(),
      this.accountId(),
      this.isArabic(),
      'account-mapping:accounts',
    ),
  );

  readonly bookErrors = computed(() =>
    this.touched() && typeof this.bookId() !== 'number'
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );
  readonly accountErrors = computed(() =>
    this.touched()
      ? postingAccountErrors(
          this.accounts(),
          this.accountId(),
          this.locale.translate('validation.required'),
          this.copy().accountDetermination.accountNotPostable,
        )
      : [],
  );
  readonly customPurposeErrors = computed(() =>
    this.touched() && this.isCustomPurpose() && !this.customPurpose().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );
  readonly effectiveFromErrors = computed(() =>
    this.touched() && !this.effectiveFrom().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );
  readonly effectiveToErrors = computed(() => {
    const from = this.effectiveFrom().trim();
    const to = this.effectiveTo().trim();
    return this.touched() && from && to && to < from
      ? [{ kind: 'range', message: this.copy().accountDetermination.effectiveRangeInvalid }]
      : [];
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      const primaryBook = this.books().find((b) => b.isPrimary && !b.isDeleted) ?? this.books()[0];
      this.touched.set(false);
      this.bookSearch.set('');
      this.accountSearch.set('');
      if (current && this.mode() !== 'add') {
        this.bookId.set(current.bookId);
        if (isStandardPurpose(current.purposeCode)) {
          this.purposeChoice.set(current.purposeCode);
          this.customPurpose.set('');
        } else {
          this.purposeChoice.set(customPurposeToken);
          this.customPurpose.set(current.purposeCode);
        }
        this.accountId.set(current.accountId);
        this.effectiveFrom.set(current.effectiveFrom);
        this.effectiveTo.set(current.effectiveTo ?? '');
      } else {
        this.bookId.set(primaryBook?.id ?? null);
        this.purposeChoice.set('CASH');
        this.customPurpose.set('');
        this.accountId.set(null);
        this.effectiveFrom.set(todayIsoDate());
        this.effectiveTo.set('');
      }
    });
  }

  save(): void {
    this.touched.set(true);
    const bookId = this.bookId();
    const accountId = this.accountId();
    const purposeCode = this.effectivePurposeCode();
    const from = this.effectiveFrom().trim();
    const to = this.effectiveTo().trim();
    if (
      typeof bookId !== 'number' ||
      typeof accountId !== 'number' ||
      this.accountErrors().length > 0 ||
      !purposeCode ||
      !from ||
      (to && to < from)
    ) {
      return;
    }
    const current = this.item();
    this.submitted.emit({
      bookId,
      purposeCode,
      sourceType: 1,
      sourceReferenceId: null,
      accountId,
      effectiveFrom: from,
      effectiveTo: to || null,
      ...(this.mode() === 'edit' && current ? { rowVersion: current.rowVersion } : {}),
    });
  }
}
