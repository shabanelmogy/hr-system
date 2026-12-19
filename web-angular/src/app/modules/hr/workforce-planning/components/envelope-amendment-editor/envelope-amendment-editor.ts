import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  NumericField,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  EnvelopeAmendmentDetail,
  EnvelopeAmendmentMutation,
  PositionEnvelopeListItem,
} from '../../types/workforce-planning';

@Component({
  selector: 'erp-envelope-amendment-editor',
  imports: [ActionButton, DialogPanel, NumericField, OptionSelect, TextField, UiTextPipe],
  templateUrl: './envelope-amendment-editor.html',
  styleUrl: './envelope-amendment-editor.scss',
})
export class EnvelopeAmendmentEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly item = input<EnvelopeAmendmentDetail | null>(null);
  readonly envelopes = input<readonly PositionEnvelopeListItem[]>([]);
  readonly pending = input<boolean>(false);
  readonly error = input<string>('');
  readonly submitted = output<EnvelopeAmendmentMutation>();
  readonly closed = output<void>();

  readonly envelopeId = signal('');
  readonly additionalHeadcount = signal(1);
  readonly additionalSalaryCost = signal(0);
  readonly justification = signal('');
  readonly touched = signal(false);

  readonly readOnly = computed(() => Boolean(this.item()) || this.pending());
  readonly title = computed(() =>
    this.text(this.item() ? 'amendments.viewTitle' : 'amendments.createTitle'),
  );
  readonly envelopeOptions = computed(() =>
    this.envelopes().map((e) => ({
      value: String(e.id),
      label: `${e.envelopeCode} — ${e.availableHeadcount} / ${e.availableSalaryBudget.toLocaleString()} ${e.currencyCode}`,
    })),
  );
  readonly envelopeError = computed(() =>
    this.touched() && Number(this.envelopeId()) <= 0 ? this.text('validation.envelope') : '',
  );
  readonly headcountError = computed(() =>
    this.touched() && this.additionalHeadcount() <= 0
      ? this.text('validation.positiveHeadcount')
      : '',
  );
  readonly costError = computed(() =>
    this.touched() && this.additionalSalaryCost() <= 0 ? this.text('validation.positiveCost') : '',
  );
  readonly justificationError = computed(() =>
    this.touched() && !this.justification().trim() ? this.text('validation.justification') : '',
  );

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      this.envelopeId.set(current ? String(current.envelopeId) : '');
      this.additionalHeadcount.set(current ? current.additionalHeadcount : 1);
      this.additionalSalaryCost.set(current ? current.additionalSalaryCost : 0);
      this.justification.set(current ? current.justification : '');
    });
  }

  text(key: string): string {
    return this.locale.translate('staffing.' + key, 'hr-workforce');
  }

  save(): void {
    this.touched.set(true);
    const id = Number(this.envelopeId());
    if (
      id <= 0 ||
      this.additionalHeadcount() <= 0 ||
      this.additionalSalaryCost() <= 0 ||
      !this.justification().trim()
    ) {
      return;
    }
    this.submitted.emit({
      envelopeId: id,
      additionalHeadcount: this.additionalHeadcount(),
      additionalSalaryCost: this.additionalSalaryCost(),
      justification: this.justification().trim(),
    });
  }
}
