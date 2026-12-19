import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DateField,
  DialogPanel,
  NumericField,
  OptionSelect,
  StatusBadge,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  PositionEnvelopeListItem,
  StaffingRequestDetail,
  StaffingRequestMutation,
  StaffingRequestPriority,
  StaffingRequestType,
} from '../../types/workforce-planning';

@Component({
  selector: 'erp-staffing-request-editor',
  imports: [
    ActionButton,
    DateField,
    DialogPanel,
    NumericField,
    OptionSelect,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './staffing-request-editor.html',
  styleUrl: './staffing-request-editor.scss',
})
export class StaffingRequestEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly item = input<StaffingRequestDetail | null>(null);
  readonly envelopes = input<readonly PositionEnvelopeListItem[]>([]);
  readonly pending = input<boolean>(false);
  readonly error = input<string>('');
  readonly submitted = output<StaffingRequestMutation>();
  readonly closed = output<void>();

  readonly envelopeId = signal('');
  readonly requestedHeadcount = signal(1);
  readonly estimatedAnnualSalaryPerSlot = signal(0);
  readonly targetStartDate = signal('');
  readonly requestType = signal('1');
  readonly priority = signal('2');
  readonly justification = signal('');
  readonly touched = signal(false);

  readonly readOnly = computed(() => Boolean(this.item()) || this.pending());
  readonly title = computed(() =>
    this.text(this.item() ? 'requests.viewTitle' : 'requests.createTitle'),
  );
  readonly envelopeOptions = computed(() =>
    this.envelopes()
      .filter((e) => Boolean(this.item()) || e.availableHeadcount > 0)
      .map((e) => ({
        value: String(e.id),
        label: `${e.envelopeCode} — ${e.availableHeadcount} / ${e.availableSalaryBudget.toLocaleString()} ${e.currencyCode}`,
      })),
  );
  readonly typeOptions = computed(() => [
    { value: '1', label: this.text('type.newHire') },
    { value: '2', label: this.text('type.replacement') },
  ]);
  readonly priorityOptions = computed(() =>
    [1, 2, 3, 4].map((p) => ({ value: String(p), label: this.text(`priority.${p}`) })),
  );

  readonly envelopeError = computed(() =>
    this.touched() && Number(this.envelopeId()) <= 0 ? this.text('validation.envelope') : '',
  );
  readonly headcountError = computed(() =>
    this.touched() && this.requestedHeadcount() <= 0
      ? this.text('validation.positiveHeadcount')
      : '',
  );
  readonly salaryError = computed(() =>
    this.touched() && this.estimatedAnnualSalaryPerSlot() < 0
      ? this.text('validation.nonNegativeSalary')
      : '',
  );
  readonly dateError = computed(() =>
    this.touched() && !this.targetStartDate().trim() ? this.text('validation.targetStartDate') : '',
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
      this.requestedHeadcount.set(current ? current.requestedHeadcount : 1);
      this.estimatedAnnualSalaryPerSlot.set(current ? current.estimatedAnnualSalaryPerSlot : 0);
      this.targetStartDate.set(current ? current.targetStartDate : '');
      this.requestType.set(current ? String(current.requestType) : '1');
      this.priority.set(current ? String(current.priority) : '2');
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
      this.requestedHeadcount() <= 0 ||
      this.estimatedAnnualSalaryPerSlot() < 0 ||
      !this.targetStartDate().trim() ||
      !this.justification().trim()
    ) {
      return;
    }
    this.submitted.emit({
      envelopeId: id,
      requestedHeadcount: this.requestedHeadcount(),
      estimatedAnnualSalaryPerSlot: this.estimatedAnnualSalaryPerSlot(),
      targetStartDate: this.targetStartDate().trim(),
      requestType: Number(this.requestType()) as StaffingRequestType,
      priority: Number(this.priority()) as StaffingRequestPriority,
      justification: this.justification().trim(),
    });
  }
}
