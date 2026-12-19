import { Component, computed, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  CopyButton,
  DialogPanel,
  FeedbackState,
  FormContainer,
  TextField,
  type FieldMessages,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AttendanceDevicesWorkspace } from '../../state/attendance-devices-workspace';

@Component({
  selector: 'erp-attendance-agent-dialog',
  imports: [
    ActionButton,
    CopyButton,
    DialogPanel,
    FeedbackState,
    FormContainer,
    FormField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './attendance-agent-dialog.html',
  styleUrl: './attendance-agent-dialog.scss',
})
export class AttendanceAgentDialog {
  readonly workspace = inject(AttendanceDevicesWorkspace);
  private readonly locale = inject(LocalizationRuntime);

  readonly messages = computed<FieldMessages>(() => ({
    required: this.text('validation.agentNameRequired'),
  }));

  tokenReader = () => this.workspace.createdAgent()?.enrollmentToken ?? null;

  text(key: string): string {
    return this.locale.translate('attendanceDevices.' + key, 'hr-attendance');
  }
}
