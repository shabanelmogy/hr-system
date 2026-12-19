import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  NumericField,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { JobOpening } from '../../types/recruitment';

@Component({
  selector: 'erp-application-dialog',
  imports: [ActionButton, DialogPanel, NumericField, OptionSelect, TextField, UiTextPipe],
  templateUrl: './application-dialog.html',
  styleUrl: './application-dialog.scss',
})
export class ApplicationDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly openings = input<readonly JobOpening[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<{
    candidate: Record<string, unknown>;
    application: Record<string, unknown>;
  }>();
  readonly closed = output<void>();

  readonly firstName = signal('');
  readonly lastName = signal('');
  readonly email = signal('');
  readonly phoneNumber = signal('');
  readonly jobOpeningId = signal('');
  readonly expectedSalary = signal('');
  readonly touched = signal(false);

  readonly openingOptions = computed(() =>
    this.openings().map((o) => ({
      value: String(o.id),
      label: `${o.openingNumber} — ${this.locale.language().startsWith('ar') ? o.positionTitleAr : o.positionTitleEn}`,
    })),
  );

  readonly requiredErrors = (val: string) =>
    this.touched() && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  text(key: string): string {
    return this.locale.translate('recruitment.' + key, 'hr-recruitment');
  }

  save(): void {
    this.touched.set(true);
    if (
      !this.firstName().trim() ||
      !this.lastName().trim() ||
      !this.email().trim() ||
      !this.jobOpeningId()
    ) {
      return;
    }
    const salary = Number(this.expectedSalary());
    this.submitted.emit({
      candidate: {
        firstName: this.firstName().trim(),
        lastName: this.lastName().trim(),
        email: this.email().trim(),
        ...(this.phoneNumber().trim() ? { phoneNumber: this.phoneNumber().trim() } : {}),
      },
      application: {
        jobOpeningId: Number(this.jobOpeningId()),
        source: 5,
        ...(salary > 0 ? { expectedSalary: salary } : {}),
      },
    });
  }
}
