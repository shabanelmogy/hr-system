import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DateField,
  DialogPanel,
  OptionSelect,
  StatusBadge,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  FiscalPeriodFrequency,
  FiscalYearDetail,
  FiscalYearMutation,
} from '../../types/ledger-setup';

@Component({
  selector: 'erp-fiscal-year-editor',
  imports: [ActionButton, DateField, DialogPanel, OptionSelect, StatusBadge, TextField, UiTextPipe],
  templateUrl: './fiscal-year-editor.html',
  styleUrl: './fiscal-year-editor.scss',
})
export class FiscalYearEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<FiscalYearDetail | null>(null);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<FiscalYearMutation>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly startDate = signal('');
  readonly endDate = signal('');
  readonly periodFrequency = signal('1');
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
  readonly frequencyOptions = computed(() => [
    { value: '1', label: this.text('frequency.monthly') },
    { value: '2', label: this.text('frequency.quarterly') },
  ]);

  readonly requiredErrors = (val: string) =>
    this.touched() && !val.trim()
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
      this.startDate.set(current && this.mode() !== 'add' ? current.startDate : '');
      this.endDate.set(current && this.mode() !== 'add' ? current.endDate : '');
      this.periodFrequency.set(
        current && this.mode() !== 'add' ? String(current.periodFrequency) : '1',
      );
    });
  }

  text(key: string): string {
    return this.locale.translate('fiscalYears.' + key, 'accounting');
  }

  save(): void {
    this.touched.set(true);
    if (
      !this.code().trim() ||
      !this.nameEn().trim() ||
      !this.nameAr().trim() ||
      !this.startDate().trim() ||
      !this.endDate().trim()
    ) {
      return;
    }
    this.submitted.emit({
      code: this.code().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      startDate: this.startDate().trim(),
      endDate: this.endDate().trim(),
      periodFrequency: Number(this.periodFrequency()) as FiscalPeriodFrequency,
    });
  }
}
