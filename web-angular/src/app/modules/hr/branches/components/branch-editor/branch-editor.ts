import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  BooleanField,
  DateField,
  DialogPanel,
  FeedbackState,
  FormCloseGuard,
  FormContainer,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { BranchWorkspace } from '../../state/branch-workspace';

@Component({
  selector: 'erp-branch-editor',
  imports: [
    ActionButton,
    BooleanField,
    DateField,
    DialogPanel,
    FeedbackState,
    FormCloseGuard,
    FormContainer,
    FormField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './branch-editor.html',
  styleUrl: './branch-editor.scss',
})
export class BranchEditor {
  readonly workspace = inject(BranchWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);
  readonly action = computed(() => this.workspace.entry()?.action ?? 'create');
  readonly viewing = computed(() => this.action() === 'view');
  readonly ready = computed(() => this.action() === 'create' || this.workspace.row() !== null);
  readonly locked = computed(
    () => this.viewing() || this.workspace.pending() || this.workspace.uncertain(),
  );
  readonly title = computed(() =>
    this.locale.translate(
      'organizationalStructure.form.' + (this.action() === 'create' ? 'add' : this.action()),
      'hr-org-structure',
      { resource: this.text('fields.branch') },
    ),
  );
  readonly textFields = [
    { key: 'code', label: 'code', type: 'text' },
    { key: 'nameEn', label: 'nameEn', type: 'text' },
    { key: 'nameAr', label: 'nameAr', type: 'text' },
    { key: 'timeZoneId', label: 'timeZone', type: 'text' },
    { key: 'email', label: 'email', type: 'email' },
    { key: 'phone', label: 'phone', type: 'text' },
  ] as const;
  readonly messages = computed(() => ({
    required: this.locale.translate('validation.required'),
    email: this.locale.translate('validation.invalidEmail'),
    branchCode: this.text('validation.code'),
    ...Object.fromEntries(
      [50, 128, 200, 254].map((count) => [
        'maxLength' + count,
        this.locale.translate('validation.maxLength', 'core', { count }),
      ]),
    ),
  }));

  text(key: string): string {
    return this.locale.translate('organizationalStructure.' + key, 'hr-org-structure');
  }
}
