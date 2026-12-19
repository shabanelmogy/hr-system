import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  BooleanField,
  DialogPanel,
  OptionSelect,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { ApplyCoaTemplateRequest, CoaOnboardingTemplate } from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

@Component({
  selector: 'erp-coa-onboarding-dialog',
  imports: [ActionButton, BooleanField, DialogPanel, OptionSelect, UiTextPipe],
  templateUrl: './coa-onboarding-dialog.html',
  styleUrl: './coa-onboarding-dialog.scss',
})
export class CoaOnboardingDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<ApplyCoaTemplateRequest>();
  readonly closed = output<void>();

  readonly template = signal<string>('2');
  readonly seedStarterJournals = signal(true);
  readonly seedDefaultMappings = signal(true);

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly templateOptions = computed(() => {
    const labels = this.copy().onboarding.templates;
    return ([2, 3, 1] as const).map((value) => ({
      value: String(value),
      label: labels[value],
    }));
  });
  readonly templateHint = computed(() => {
    const value = Number(this.template()) as CoaOnboardingTemplate;
    return this.copy().onboarding.templateHints[value];
  });

  apply(): void {
    this.submitted.emit({
      template: Number(this.template()) as CoaOnboardingTemplate,
      seedStarterJournals: this.seedStarterJournals(),
      seedDefaultMappings: this.seedDefaultMappings(),
    });
  }
}
