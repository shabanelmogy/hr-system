import { Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DateField,
  DialogPanel,
  FormContainer,
  TextField,
  type FieldMessages,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { OrgStructureWorkspace } from '../../state/org-structure-workspace';

@Component({
  selector: 'erp-job-description-decision-dialog',
  imports: [ActionButton, DateField, DialogPanel, FormContainer, FormField, TextField, UiTextPipe],
  templateUrl: './job-description-decision-dialog.html',
  styleUrl: './job-description-decision-dialog.scss',
})
export class JobDescriptionDecisionDialog {
  readonly workspace = inject(OrgStructureWorkspace);
  private readonly locale = inject(LocalizationRuntime);

  readonly action = this.workspace.decisionAction;
  readonly title = computed(() =>
    this.text(this.action() === 'approve' ? 'decision.approveTitle' : 'decision.rejectTitle'),
  );
  readonly submitLabel = computed(() =>
    this.text(this.action() === 'approve' ? 'decision.approve' : 'decision.reject'),
  );
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    date: this.locale.translate('validation.invalidDate'),
  }));

  text(key: string): string {
    return this.locale.translate('organizationalStructure.' + key, 'hr-org-structure');
  }
}
