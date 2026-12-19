import { Component, computed, inject, input, output } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  ProgressMeter,
  StatusBadge,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { PositionEnvelopeDetail } from '../../types/workforce-planning';

@Component({
  selector: 'erp-position-envelope-details',
  imports: [ActionButton, DialogPanel, ProgressMeter, StatusBadge, UiTextPipe],
  templateUrl: './position-envelope-details.html',
  styleUrl: './position-envelope-details.scss',
})
export class PositionEnvelopeDetails {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly item = input<PositionEnvelopeDetail | null>(null);
  readonly loading = input<boolean>(false);
  readonly error = input<string>('');
  readonly closed = output<void>();

  readonly headcountUsed = computed(() => {
    const current = this.item();
    if (!current) return 0;
    return Math.max(0, current.authorizedHeadcount - current.availableHeadcount);
  });

  readonly salaryUsed = computed(() => {
    const current = this.item();
    if (!current) return 0;
    return Math.max(0, current.authorizedSalaryBudget - current.availableSalaryBudget);
  });

  text(key: string): string {
    return this.locale.translate('envelopes.' + key, 'hr-workforce');
  }
}
