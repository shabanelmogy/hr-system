import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountNatureCode,
  AccountTypeDefinition,
  AccountTypeDefinitionMutation,
} from '../../types/ledger-setup';

@Component({
  selector: 'erp-account-type-editor',
  imports: [ActionButton, DialogPanel, OptionSelect, TextField, UiTextPipe],
  templateUrl: './account-type-editor.html',
  styleUrl: './account-type-editor.scss',
})
export class AccountTypeEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<AccountTypeDefinition | null>(null);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<AccountTypeDefinitionMutation>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly natureCode = signal<AccountNatureCode>('ASSET');
  readonly touched = signal(false);

  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly natureReadOnly = computed(() => this.readOnly() || this.item()?.isSystem === true);
  readonly title = computed(() =>
    this.text(
      this.mode() === 'add'
        ? 'form.addTitle'
        : this.mode() === 'edit'
          ? 'form.editTitle'
          : 'form.viewTitle',
    ),
  );
  readonly natureOptions = computed(() =>
    (['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE', 'OFF_BALANCE'] as const).map(
      (value) => ({ value, label: this.text(`nature.${value}`) }),
    ),
  );
  readonly codeErrors = computed(() =>
    this.touched() && !/^[A-Za-z][A-Za-z0-9_-]*$/.test(this.code().trim())
      ? [{ kind: 'pattern', message: this.text('validation.code') }]
      : [],
  );
  readonly requiredErrors = (value: string) =>
    this.touched() && !value.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      this.code.set(current && this.mode() !== 'add' ? current.code : '');
      this.nameEn.set(current && this.mode() !== 'add' ? current.nameEn : '');
      this.nameAr.set(current && this.mode() !== 'add' ? current.nameAr : '');
      this.natureCode.set(current && this.mode() !== 'add' ? current.natureCode : 'ASSET');
    });
  }

  text(key: string): string {
    return this.locale.translate('accountTypes.' + key, 'accounting');
  }

  setNatureCode(value: string): void {
    const allowed = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE', 'OFF_BALANCE'] as const;
    if (allowed.includes(value as (typeof allowed)[number])) {
      this.natureCode.set(value as AccountNatureCode);
    }
  }

  save(): void {
    this.touched.set(true);
    if (
      !/^[A-Za-z][A-Za-z0-9_-]*$/.test(this.code().trim()) ||
      !this.nameEn().trim() ||
      !this.nameAr().trim()
    ) {
      return;
    }
    this.submitted.emit({
      code: this.code().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      natureCode: this.natureCode(),
    });
  }
}
