import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DialogPanel,
  FormCloseGuard,
  FormContainer,
  NumericField,
  OptionSelect,
  TextField,
  type FieldMessages,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AttendanceDevicesWorkspace } from '../../state/attendance-devices-workspace';

@Component({
  selector: 'erp-attendance-device-editor',
  imports: [
    ActionButton,
    DialogPanel,
    FormCloseGuard,
    FormContainer,
    FormField,
    NumericField,
    OptionSelect,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './attendance-device-editor.html',
  styleUrl: './attendance-device-editor.scss',
})
export class AttendanceDeviceEditor {
  readonly workspace = inject(AttendanceDevicesWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);

  readonly viewing = computed(() => this.workspace.entry()?.action === 'view');
  readonly editing = computed(() => this.workspace.entry()?.action === 'edit');
  readonly locked = computed(() => this.viewing() || this.workspace.pending());
  readonly title = computed(() => this.text(this.editing() ? 'editDevice' : 'addDevice'));

  readonly providerOptions = computed(() => {
    const state = this.workspace.providers.state();
    return state.kind === 'ready'
      ? state.data.map((p) => ({ value: p.providerId, label: p.displayName }))
      : [];
  });
  readonly branchOptions = computed(() => {
    const state = this.workspace.branches.state();
    const isAr = this.locale.language().startsWith('ar');
    return state.kind === 'ready'
      ? state.data.map((b) => ({
          value: String(b.id),
          label: `${b.branchCode} — ${isAr ? b.nameAr : b.nameEn}`,
        }))
      : [];
  });
  readonly agentOptions = computed(() => {
    const state = this.workspace.agents.state();
    return state.kind === 'ready' ? state.data.map((a) => ({ value: a.id, label: a.name })) : [];
  });

  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    portRange: this.text('validation.portRange'),
  }));

  text(key: string): string {
    return this.locale.translate('attendanceDevices.' + key, 'hr-attendance');
  }

  select(field: 'providerId' | 'branchId' | 'attendanceAgentId', value: string): void {
    this.workspace.form[field]().value.set(value);
    this.workspace.form[field]().markAsDirty();
  }
}
