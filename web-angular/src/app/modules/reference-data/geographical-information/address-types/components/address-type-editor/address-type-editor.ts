import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  LocalizationRuntime,
  UiTextPipe,
} from '../../../../../../platform/localization/public-api';
import {
  ActionButton,
  DialogPanel,
  FeedbackState,
  FormCloseGuard,
  FormContainer,
  TextField,
} from '../../../../../../shared/ui/public-api';
import { AddressTypeWorkspace } from '../../state/address-type-workspace';
import { addressTypeFields } from '../../types/address-type';

@Component({
  selector: 'erp-address-type-editor',
  imports: [
    ActionButton,
    DialogPanel,
    FeedbackState,
    FormCloseGuard,
    FormContainer,
    FormField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './address-type-editor.html',
})
export class AddressTypeEditor {
  readonly workspace = inject(AddressTypeWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);
  readonly fields = addressTypeFields;
  readonly action = computed(() => this.workspace.entry()?.action ?? 'create');
  readonly viewing = computed(() => this.action() === 'view');
  readonly ready = computed(() => this.action() === 'create' || this.workspace.row() !== null);
  readonly locked = computed(
    () => this.viewing() || this.workspace.pending() || this.workspace.uncertain(),
  );
  readonly title = computed(
    () => 'addressTypes.' + (this.action() === 'create' ? 'add' : this.action()),
  );
  readonly messages = computed(() => ({
    required: this.locale.translate('validation.required'),
    minLength: this.locale.translate('validation.minLength', 'core', { count: 2 }),
    maxLength: this.locale.translate('validation.maxLength', 'core', { count: 100 }),
    invalidText: this.locale.translate('validation.invalidText'),
  }));
}
