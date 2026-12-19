import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ActionButton,
  BooleanField,
  DialogPanel,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { LedgerSetupService } from '../../services/ledger-setup-service';
import type {
  AccountCurrencyPolicy,
  AccountItem,
  AccountLookup,
  AccountMutation,
  AccountType,
  Currency,
  ManualPostingPolicy,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

@Component({
  selector: 'erp-account-editor',
  imports: [ActionButton, BooleanField, DialogPanel, OptionSelect, TextField, UiTextPipe],
  templateUrl: './account-editor.html',
  styleUrl: './account-editor.scss',
})
export class AccountEditor {
  private readonly locale = inject(LocalizationRuntime);
  private readonly service = inject(LedgerSetupService);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<AccountItem | null>(null);
  readonly initialParentId = input<number | null>(null);
  readonly excludedParentIds = input<ReadonlySet<number>>(new Set<number>());
  readonly hasChildren = input(false);
  readonly accounts = input<readonly AccountLookup[]>([]);
  readonly currencies = input<readonly Currency[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<AccountMutation>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly codeManuallyEdited = signal(false);
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly accountType = signal<string>('1');
  readonly parentAccountId = signal<string>('0');
  readonly allowPosting = signal(true);
  readonly manualPostingPolicy = signal<string>('1');
  readonly currencyPolicy = signal<string>('1');
  readonly specificCurrencyId = signal<string>('0');
  readonly proposalLoading = signal(false);
  readonly touched = signal(false);

  private proposalToken = 0;

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly title = computed(() =>
    this.locale.translate(
      this.mode() === 'add'
        ? 'ledgerSetup.accounts.form.addTitle'
        : this.mode() === 'edit'
          ? 'ledgerSetup.accounts.form.editTitle'
          : 'ledgerSetup.accounts.form.viewTitle',
      'accounting',
    ),
  );

  readonly parentOptions = computed(() => {
    const currentId = this.mode() === 'add' ? null : (this.item()?.id ?? null);
    const excluded = this.excludedParentIds();
    const items = this.accounts().filter(
      (account) => !account.allowPosting && account.id !== currentId && !excluded.has(account.id),
    );
    return [
      { value: '0', label: this.copy().accounts.noParent },
      ...items.map((account) => ({
        value: String(account.id),
        label: `${account.code} — ${this.localizedName(account.nameAr, account.nameEn)}`,
      })),
    ];
  });

  readonly typeOptions = computed(() => {
    const labels = this.copy().accountTypes;
    return ([1, 2, 3, 4, 5, 6] as const).map((value) => ({
      value: String(value),
      label: labels[value],
    }));
  });

  readonly manualPolicyOptions = computed(() =>
    ([1, 2, 3] as const).map((value) => ({
      value: String(value),
      label: this.locale.translate(
        `ledgerSetup.enums.manualPosting.${value === 1 ? 'allowed' : value === 2 ? 'restricted' : 'blocked'}`,
        'accounting',
      ),
    })),
  );

  readonly currencyPolicyOptions = computed(() =>
    ([1, 2, 3] as const).map((value) => ({
      value: String(value),
      label: this.locale.translate(
        `ledgerSetup.enums.currencyPolicy.${value === 1 ? 'any' : value === 2 ? 'functionalOnly' : 'specificCurrency'}`,
        'accounting',
      ),
    })),
  );

  readonly currencyOptions = computed(() =>
    this.currencies()
      .filter((currency) => !currency.isDeleted)
      .map((currency) => ({
        value: String(currency.id),
        label: `${currency.currencyCode} — ${this.localizedName(currency.nameAr, currency.nameEn)}`,
      })),
  );

  readonly codeErrors = computed(() =>
    this.touched() && !this.code().trim()
      ? [{ kind: 'required', message: this.copy().accounts.accountCodeRequired }]
      : [],
  );

  readonly specificCurrencyErrors = computed(() =>
    this.touched() && this.currencyPolicy() === '3' && Number(this.specificCurrencyId()) <= 0
      ? [{ kind: 'required', message: this.copy().accounts.specificCurrencyRequired }]
      : [],
  );

  readonly requiredErrors = (value: string) =>
    this.touched() && !value.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const mode = this.mode();
      const current = this.item();
      const presetParent = this.initialParentId();
      this.touched.set(false);
      this.codeManuallyEdited.set(false);

      if (mode === 'add') {
        const parentId = presetParent ?? null;
        const parentLookup =
          parentId !== null ? this.accounts().find((item) => item.id === parentId) : undefined;
        this.code.set('');
        this.nameEn.set('');
        this.nameAr.set('');
        this.accountType.set(String(parentLookup?.accountType ?? 1));
        this.parentAccountId.set(parentId !== null ? String(parentId) : '0');
        this.allowPosting.set(parentId !== null);
        this.manualPostingPolicy.set('1');
        this.currencyPolicy.set('1');
        this.specificCurrencyId.set('0');
        void this.loadProposal(parentId);
      } else if (current) {
        this.code.set(current.code);
        this.nameEn.set(current.nameEn);
        this.nameAr.set(current.nameAr);
        this.accountType.set(String(current.accountType));
        this.parentAccountId.set(
          current.parentAccountId !== null ? String(current.parentAccountId) : '0',
        );
        this.allowPosting.set(current.allowPosting);
        this.manualPostingPolicy.set(String(current.manualPostingPolicy));
        this.currencyPolicy.set(String(current.currencyPolicy));
        this.specificCurrencyId.set(
          current.specificCurrencyId !== null ? String(current.specificCurrencyId) : '0',
        );
      }
    });
  }

  private localizedName(nameAr: string, nameEn: string): string {
    return this.locale.language().toLowerCase().startsWith('ar') ? nameAr : nameEn;
  }

  onCodeInput(value: string): void {
    this.code.set(value);
    if (this.mode() === 'add') {
      this.codeManuallyEdited.set(true);
    }
  }

  onParentChange(value: string): void {
    this.parentAccountId.set(value);
    const parentId = Number(value) > 0 ? Number(value) : null;
    if (this.mode() === 'add') {
      if (parentId !== null) {
        const parent = this.accounts().find((item) => item.id === parentId);
        if (parent) {
          this.accountType.set(String(parent.accountType));
        }
      }
      if (!this.codeManuallyEdited()) {
        void this.loadProposal(parentId);
      }
    }
  }

  private async loadProposal(parentId: number | null): Promise<void> {
    const token = ++this.proposalToken;
    this.proposalLoading.set(true);
    try {
      const proposed = await firstValueFrom(this.service.accountCodeProposal(parentId));
      if (token === this.proposalToken && !this.codeManuallyEdited() && this.mode() === 'add') {
        this.code.set(proposed);
      }
    } catch {
      // Keep editable code input empty when proposal endpoint is temporarily unavailable.
    } finally {
      if (token === this.proposalToken) {
        this.proposalLoading.set(false);
      }
    }
  }

  text(key: string): string {
    return this.locale.translate('ledgerSetup.' + key, 'accounting');
  }

  save(): void {
    this.touched.set(true);
    const policy = Number(this.currencyPolicy()) as AccountCurrencyPolicy;
    const specificId = Number(this.specificCurrencyId());
    if (
      !this.code().trim() ||
      !this.nameEn().trim() ||
      !this.nameAr().trim() ||
      (policy === 3 && specificId <= 0)
    ) {
      return;
    }

    const parentId = Number(this.parentAccountId());
    this.submitted.emit({
      code: this.code().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      accountType: Number(this.accountType()) as AccountType,
      parentAccountId: parentId > 0 ? parentId : null,
      allowPosting: this.hasChildren() ? false : this.allowPosting(),
      manualPostingPolicy: Number(this.manualPostingPolicy()) as ManualPostingPolicy,
      currencyPolicy: policy,
      specificCurrencyId: policy === 3 && specificId > 0 ? specificId : null,
      rowVersion: this.mode() === 'edit' ? (this.item()?.rowVersion ?? null) : null,
      accountHierarchyLevelId:
        this.mode() === 'edit' ? (this.item()?.accountHierarchyLevelId ?? null) : null,
    });
  }
}
