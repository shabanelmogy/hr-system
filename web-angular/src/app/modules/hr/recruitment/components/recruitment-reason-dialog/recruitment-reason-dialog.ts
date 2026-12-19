import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ActionButton, DialogPanel, TextField } from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';

@Component({
  selector: 'erp-recruitment-reason-dialog',
  imports: [ActionButton, DialogPanel, TextField, UiTextPipe],
  templateUrl: './recruitment-reason-dialog.html',
  styleUrl: './recruitment-reason-dialog.scss',
})
export class RecruitmentReasonDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly fieldLabel = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly pending = input(false);
  readonly confirmed = output<string>();
  readonly closed = output<void>();

  readonly value = signal('');
  readonly touched = signal(false);
  readonly errors = computed(() =>
    this.touched() && !this.value().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );

  submit(): void {
    this.touched.set(true);
    const trimmed = this.value().trim();
    if (!trimmed) return;
    this.confirmed.emit(trimmed);
    this.value.set('');
    this.touched.set(false);
  }

  cancel(): void {
    this.value.set('');
    this.touched.set(false);
    this.closed.emit();
  }
}
