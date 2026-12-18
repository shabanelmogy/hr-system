import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DialogPanel,
  FormCloseGuard,
  FormContainer,
  TextField,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { RolesWorkspace } from '../../state/roles-workspace';

@Component({
  selector: 'erp-role-editor',
  imports: [
    ActionButton,
    DialogPanel,
    FormCloseGuard,
    FormContainer,
    FormField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './role-editor.html',
})
export class RoleEditor {
  readonly workspace = inject(RolesWorkspace);
  readonly guard = viewChild.required(FormCloseGuard);
  private readonly locale = inject(LocalizationRuntime);
  readonly viewing = computed(() => this.workspace.active()?.action === 'view');
  readonly title = computed(() =>
    this.locale.translate(
      this.viewing()
        ? 'actions.view'
        : this.workspace.active()?.action === 'edit'
          ? 'actions.edit'
          : 'actions.add',
    ),
  );
  readonly messages = computed(() => ({
    required: this.locale.translate('validation.required'),
    minLength: this.locale.translate('validation.minLength', 'core', { count: 3 }),
    maxLength: this.locale.translate('validation.maxLength', 'core', { count: 50 }),
  }));
}
