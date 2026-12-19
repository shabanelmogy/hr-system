import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DialogPanel,
  FormContainer,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AttendanceDevicesWorkspace } from '../../state/attendance-devices-workspace';

@Component({
  selector: 'erp-attendance-device-credentials-dialog',
  imports: [ActionButton, DialogPanel, FormContainer, FormField, TextField, UiTextPipe],
  templateUrl: './attendance-device-credentials-dialog.html',
  styleUrl: './attendance-device-credentials-dialog.scss',
})
export class AttendanceDeviceCredentialsDialog {
  readonly workspace = inject(AttendanceDevicesWorkspace);
  private readonly locale = inject(LocalizationRuntime);

  text(key: string): string {
    return this.locale.translate('attendanceDevices.' + key, 'hr-attendance');
  }
}
