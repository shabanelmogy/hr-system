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
import type { ApprovedStaffingOption } from '../../types/recruitment';

@Component({
  selector: 'erp-requisition-dialog',
  imports: [
    ActionButton,
    DateField,
    DialogPanel,
    NumericField,
    OptionSelect,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './requisition-dialog.html',
  styleUrl: './requisition-dialog.scss',
})
export class RequisitionDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly staffingOptions = input<readonly ApprovedStaffingOption[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<Record<string, unknown>>();
  readonly closed = output<void>();

  readonly staffingRequestId = signal('');
  readonly requestedPositions = signal('1');
  readonly employmentType = signal('1');
  readonly workArrangement = signal('1');
  readonly targetHireDate = signal('');
  readonly businessReason = signal('');
  readonly touched = signal(false);

  readonly requestOptions = computed(() =>
    this.staffingOptions().map((o) => ({
      value: String(o.id),
      label: `${o.envelopeCode} (${o.remainingAllocatable} / ${o.currencyCode})`,
    })),
  );
  readonly employmentOptions = computed(() => [
    { value: '1', label: this.text('types.fullTime') },
    { value: '2', label: this.text('types.partTime') },
    { value: '3', label: this.text('types.temporary') },
    { value: '4', label: this.text('types.contract') },
    { value: '5', label: this.text('types.internship') },
  ]);
  readonly workOptions = computed(() => [
    { value: '1', label: this.text('work.onSite') },
    { value: '2', label: this.text('work.remote') },
    { value: '3', label: this.text('work.hybrid') },
  ]);

  readonly reasonErrors = computed(() =>
    this.touched() && !this.businessReason().trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [],
  );

  text(key: string): string {
    return this.locale.translate('recruitment.' + key, 'hr-recruitment');
  }

  save(): void {
    this.touched.set(true);
    const count = Number(this.requestedPositions()) || 0;
    if (!this.staffingRequestId() || count <= 0 || !this.businessReason().trim()) return;
    this.submitted.emit({
      staffingRequestId: Number(this.staffingRequestId()),
      requestedPositions: count,
      employmentType: Number(this.employmentType()),
      workArrangement: Number(this.workArrangement()),
      ...(this.targetHireDate().trim() ? { targetHireDate: this.targetHireDate().trim() } : {}),
      businessReason: this.businessReason().trim(),
    });
  }
}
