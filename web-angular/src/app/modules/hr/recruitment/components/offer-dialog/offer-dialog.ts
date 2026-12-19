import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DateField,
  DialogPanel,
  NumericField,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';

@Component({
  selector: 'erp-offer-dialog',
  imports: [
    ActionButton,
    DateField,
    DialogPanel,
    NumericField,
    OptionSelect,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './offer-dialog.html',
  styleUrl: './offer-dialog.scss',
})
export class OfferDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly applicationId = input<number | null>(null);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<Record<string, unknown>>();
  readonly closed = output<void>();

  readonly offeredSalary = signal('0');
  readonly currencyCode = signal('EGP');
  readonly payFrequency = signal('4');
  readonly startDate = signal('');
  readonly expiryDate = signal('');
  readonly touched = signal(false);

  readonly payOptions = computed(() => [
    { value: '1', label: this.text('pay.hourly') },
    { value: '2', label: this.text('pay.daily') },
    { value: '3', label: this.text('pay.weekly') },
    { value: '4', label: this.text('pay.monthly') },
    { value: '5', label: this.text('pay.annually') },
  ]);

  readonly requiredErrors = (val: string) =>
    this.touched() && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  text(key: string): string {
    return this.locale.translate('recruitment.' + key, 'hr-recruitment');
  }

  save(): void {
    this.touched.set(true);
    const appId = this.applicationId();
    const salary = Number(this.offeredSalary()) || 0;
    if (!appId || salary <= 0 || !this.startDate().trim() || !this.expiryDate().trim()) return;
    this.submitted.emit({
      employmentApplicationId: appId,
      offeredSalary: salary,
      currencyCode: this.currencyCode().trim().toUpperCase() || 'EGP',
      payFrequency: Number(this.payFrequency()),
      startDate: this.startDate().trim(),
      expiryDate: this.expiryDate().trim(),
    });
  }
}
