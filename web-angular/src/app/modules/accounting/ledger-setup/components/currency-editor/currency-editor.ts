import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { ActionButton, DialogPanel, TextField } from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { Currency, CurrencyMutation } from '../../types/ledger-setup';

@Component({
  selector: 'erp-currency-editor',
  imports: [ActionButton, DialogPanel, TextField, UiTextPipe],
  templateUrl: './currency-editor.html',
  styleUrl: './currency-editor.scss',
})
export class CurrencyEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<Currency | null>(null);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<CurrencyMutation>();
  readonly closed = output<void>();

  readonly currencyCode = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly symbol = signal('');
  readonly touched = signal(false);

  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly title = computed(() =>
    this.text(
      this.mode() === 'add'
        ? 'form.addTitle'
        : this.mode() === 'edit'
          ? 'form.editTitle'
          : 'form.viewTitle',
    ),
  );

  readonly codeErrors = computed(() =>
    this.touched() && !/^[A-Za-z]{3}$/.test(this.currencyCode().trim())
      ? [{ kind: 'pattern', message: this.text('validation.code') }]
      : [],
  );
  readonly requiredErrors = (val: string) =>
    this.touched() && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      this.currencyCode.set(current && this.mode() !== 'add' ? current.currencyCode : '');
      this.nameEn.set(current && this.mode() !== 'add' ? current.nameEn : '');
      this.nameAr.set(current && this.mode() !== 'add' ? current.nameAr : '');
      this.symbol.set(current && this.mode() !== 'add' ? current.symbol : '');
    });
  }

  text(key: string): string {
    return this.locale.translate('currencies.' + key, 'accounting');
  }

  save(): void {
    this.touched.set(true);
    if (
      !/^[A-Za-z]{3}$/.test(this.currencyCode().trim()) ||
      !this.nameEn().trim() ||
      !this.nameAr().trim() ||
      !this.symbol().trim()
    ) {
      return;
    }
    this.submitted.emit({
      currencyCode: this.currencyCode().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      symbol: this.symbol().trim(),
    });
  }
}
