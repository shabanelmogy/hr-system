import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  BooleanField,
  DateField,
  DialogPanel,
  FormCloseGuard,
  FormContainer,
  TextField,
  type FieldMessages,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AppointmentWorkspace } from '../../state/appointment-workspace';

@Component({
  selector: 'erp-appointment-editor',
  imports: [
    ActionButton,
    BooleanField,
    DateField,
    DialogPanel,
    FormCloseGuard,
    FormContainer,
    FormField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './appointment-editor.html',
  styleUrl: './appointment-editor.scss',
})
export class AppointmentEditor {
  readonly workspace = inject(AppointmentWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);

  readonly viewing = computed(() => this.workspace.entry()?.action === 'view');
  readonly editing = computed(() => this.workspace.entry()?.action === 'edit');
  readonly locked = computed(() => this.viewing() || this.workspace.pending());
  readonly isAllDay = computed(() => this.workspace.form.isAllDay().value());
  readonly title = computed(() =>
    this.text(this.viewing() ? 'viewTitle' : this.editing() ? 'editTitle' : 'addTitle'),
  );
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    minlength: this.text('validation.titleMin'),
    maxlength: this.text('validation.titleMax'),
    date: this.text('validation.invalidDate'),
    invalidTime: this.text('validation.invalidDate'),
    allDayEnd: this.text('validation.allDayEnd'),
    endAfterStart: this.text('validation.endAfterStart'),
  }));

  text(key: string): string {
    return this.locale.translate('appointments.' + key, 'crm');
  }
}
