import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  BooleanField,
  DialogPanel,
  FeedbackState,
  FormCloseGuard,
  FormContainer,
  NumericField,
  OptionSelect,
  TextField,
  type FieldMessages,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { OrgStructureWorkspace } from '../../state/org-structure-workspace';

@Component({
  selector: 'erp-org-structure-editor',
  imports: [
    ActionButton,
    BooleanField,
    DialogPanel,
    FeedbackState,
    FormCloseGuard,
    FormContainer,
    FormField,
    NumericField,
    OptionSelect,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './org-structure-editor.html',
  styleUrl: './org-structure-editor.scss',
})
export class OrgStructureEditor {
  readonly workspace = inject(OrgStructureWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);

  readonly viewing = computed(() => this.workspace.entry()?.action === 'view');
  readonly editing = computed(() => this.workspace.entry()?.action === 'edit');
  readonly ready = computed(() =>
    !this.editing() && !this.viewing() ? true : this.workspace.detail.state().kind === 'ready',
  );
  readonly locked = computed(() => this.viewing() || this.workspace.pending());
  readonly resource = this.workspace.resource;
  readonly isCentralized = computed(() => this.workspace.form.isCentralized().value());

  readonly title = computed(() => this.text('resources.' + this.resource()));
  readonly branchOptions = computed(() =>
    this.workspace.optionsOf(this.workspace.branches.state(), this.locale.language()),
  );
  readonly departmentOptions = computed(() =>
    this.workspace.optionsOf(this.workspace.departments.state(), this.locale.language()),
  );
  readonly divisionOptions = computed(() =>
    this.workspace.optionsOf(this.workspace.divisions.state(), this.locale.language()),
  );
  readonly jobTitleOptions = computed(() =>
    this.workspace.optionsOf(this.workspace.jobTitles.state(), this.locale.language()),
  );
  readonly jobLevelOptions = computed(() =>
    this.workspace.optionsOf(this.workspace.jobLevels.state(), this.locale.language()),
  );
  readonly costCenterOptions = computed(() =>
    this.workspace.costCenterOptions(this.locale.language()),
  );
  readonly messages = computed<FieldMessages>(() => ({
    required: this.locale.translate('validation.required'),
    code: this.text('validation.code'),
    salaryRange: this.text('validation.salaryRange'),
    maxlength: this.locale.translate('validation.maxLength').replace('{{count}}', '200'),
  }));

  text(key: string): string {
    return this.locale.translate('organizationalStructure.' + key, 'hr-org-structure');
  }

  selectField(
    field:
      | 'branchId'
      | 'parentDepartmentId'
      | 'departmentId'
      | 'divisionId'
      | 'jobTitleId'
      | 'jobLevelId'
      | 'costCenterCode',
    value: string,
  ): void {
    this.workspace.form[field]().value.set(value);
    this.workspace.form[field]().markAsDirty();
  }
}
