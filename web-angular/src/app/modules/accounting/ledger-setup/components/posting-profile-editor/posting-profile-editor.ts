import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  DateField,
  DialogPanel,
  NumericField,
  OptionSelect,
  ReferenceField,
  StatusBadge,
  TextField,
  type ReferenceId,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountLookup,
  BookItem,
  PostingProfileItem,
  PostingProfileMutation,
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
  selector: 'erp-posting-profile-editor',
  imports: [
    ActionButton,
    AppIcon,
    DateField,
    DialogPanel,
    NumericField,
    OptionSelect,
    ReferenceField,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './posting-profile-editor.html',
  styleUrl: './posting-profile-editor.scss',
})
export class PostingProfileEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<PostingProfileItem | null>(null);
  readonly books = input<readonly BookItem[]>([]);
  readonly accounts = input<readonly AccountLookup[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<PostingProfileMutation>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly bookId = signal<ReferenceId | null>(null);
  readonly bookSearch = signal('');
  readonly purposeChoice = signal<string>('CASH');
  readonly customPurpose = signal('');
  readonly accountId = signal<ReferenceId | null>(null);
  readonly accountSearch = signal('');
  readonly priority = signal('10');
  readonly version = signal('1');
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
      ? ad.addProfile
      : this.mode() === 'edit'
        ? ad.editProfile
        : ad.viewProfile;
  });

  readonly purposeOptions = computed(() => buildPurposeOptions(this.copy()));
  readonly bookSource = computed(() =>
    buildBookReferenceSource(
      this.books(),
      this.bookSearch(),
      this.isArabic(),
      'posting-profile:books',
    ),
  );
  readonly bookSelection = computed(() =>
    buildBookSelection(this.books(), this.bookId(), this.isArabic(), 'posting-profile:books'),
  );
  readonly accountSource = computed(() =>
    buildPostingAccountReferenceSource(
      this.accounts(),
      this.accountSearch(),
      this.isArabic(),
      'posting-profile:accounts',
    ),
  );
  readonly accountSelection = computed(() =>
    buildAccountSelection(
      this.accounts(),
      this.accountId(),
      this.isArabic(),
      'posting-profile:accounts',
    ),
  );

  readonly requiredTextErrors = (val: string) =>
    this.touched() && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];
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
  readonly priorityErrors = computed(() => {
    if (!this.touched()) return [];
    const parsed = Number(this.priority());
    return !this.priority().trim() || !Number.isInteger(parsed) || parsed < 0
      ? [{ kind: 'range', message: this.copy().accountDetermination.priorityInvalid }]
      : [];
  });
  readonly versionErrors = computed(() => {
    if (!this.touched()) return [];
    const parsed = Number(this.version());
    return !this.version().trim() || !Number.isInteger(parsed) || parsed < 1
      ? [{ kind: 'range', message: this.copy().accountDetermination.versionInvalid }]
      : [];
  });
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
        this.code.set(current.code);
        this.nameEn.set(current.nameEn);
        this.nameAr.set(current.nameAr);
        this.bookId.set(current.bookId);
        if (isStandardPurpose(current.purposeCode)) {
          this.purposeChoice.set(current.purposeCode);
          this.customPurpose.set('');
        } else {
          this.purposeChoice.set(customPurposeToken);
          this.customPurpose.set(current.purposeCode);
        }
        this.accountId.set(current.accountId);
        this.priority.set(String(current.priority));
        this.version.set(String(current.version));
        this.effectiveFrom.set(current.effectiveFrom);
        this.effectiveTo.set(current.effectiveTo ?? '');
      } else {
        this.code.set('');
        this.nameEn.set('');
        this.nameAr.set('');
        this.bookId.set(primaryBook?.id ?? null);
        this.purposeChoice.set('CASH');
        this.customPurpose.set('');
        this.accountId.set(null);
        this.priority.set('10');
        this.version.set('1');
        this.effectiveFrom.set(todayIsoDate());
        this.effectiveTo.set('');
      }
    });
  }

  save(): void {
    this.touched.set(true);
    const code = this.code().trim().toUpperCase();
    const nameEn = this.nameEn().trim();
    const nameAr = this.nameAr().trim();
    const bookId = this.bookId();
    const accountId = this.accountId();
    const purposeCode = this.effectivePurposeCode();
    const priority = Number(this.priority());
    const version = Number(this.version());
    const from = this.effectiveFrom().trim();
    const to = this.effectiveTo().trim();

    if (
      !code ||
      !nameEn ||
      !nameAr ||
      typeof bookId !== 'number' ||
      typeof accountId !== 'number' ||
      this.accountErrors().length > 0 ||
      !purposeCode ||
      !this.priority().trim() ||
      !Number.isInteger(priority) ||
      priority < 0 ||
      !this.version().trim() ||
      !Number.isInteger(version) ||
      version < 1 ||
      !from ||
      (to && to < from)
    ) {
      return;
    }

    const current = this.item();
    this.submitted.emit({
      bookId,
      code,
      nameEn,
      nameAr,
      purposeCode,
      contextType: 1,
      contextReferenceId: null,
      accountId,
      priority,
      version,
      effectiveFrom: from,
      effectiveTo: to || null,
      ...(this.mode() === 'edit' && current ? { rowVersion: current.rowVersion } : {}),
    });
  }
}
