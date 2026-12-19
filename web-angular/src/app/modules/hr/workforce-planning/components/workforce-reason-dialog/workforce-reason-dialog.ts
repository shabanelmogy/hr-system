import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';

export interface ReasonOption {
  readonly value: string;
  readonly label: string;
}

@Component({
  selector: 'erp-workforce-reason-dialog',
  imports: [ActionButton, DialogPanel, OptionSelect, TextField, UiTextPipe],
  templateUrl: './workforce-reason-dialog.html',
  styleUrl: './workforce-reason-dialog.scss',
})
export class WorkforceReasonDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly confirmLabel = input.required<string>();
  readonly fieldLabel = input.required<string>();
  readonly pending = input<boolean>(false);
  readonly errorKey = input<string>('');
  readonly options = input<readonly ReasonOption[] | null>(null);
  readonly initialValue = input<string>('');

  readonly confirmed = output<string>();
  readonly closed = output<void>();

  readonly draft = signal('');
  readonly touched = signal(false);

  readonly value = computed(() => (this.touched() ? this.draft() : this.initialValue()));
  readonly invalid = computed(() => this.touched() && !this.value().trim());
  readonly requiredText = computed(() => this.locale.translate('validation.required'));
  readonly errors = computed(() =>
    this.invalid() ? [{ kind: 'required', message: this.requiredText() }] : [],
  );

  onValueChange(next: string): void {
    this.touched.set(true);
    this.draft.set(next);
  }

  submit(): void {
    this.touched.set(true);
    const trimmed = this.value().trim();
    if (!trimmed) return;
    this.confirmed.emit(trimmed);
  }

  cancel(): void {
    this.touched.set(false);
    this.draft.set('');
    this.closed.emit();
  }
}
