import { Component, computed, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  AppIcon,
  DialogPanel,
  FeedbackState,
  FormCloseGuard,
  FormContainer,
  MultiReferenceField,
  ReferenceField,
  TextField,
  type ReferenceSource,
} from '../../../../shared/ui/public-api';
import { UiTextPipe } from '../../../localization/public-api';
import { UserFormPresentation } from '../../presentation/user-form-presentation';
import { branchAccessText } from '../../presentation/user-branch-access-presentation';
import { UserEditorState } from '../../state/user-editor-state';

@Component({
  selector: 'erp-user-editor',
  providers: [UserFormPresentation],
  imports: [
    ActionButton,
    AppIcon,
    DialogPanel,
    FeedbackState,
    FormCloseGuard,
    FormContainer,
    FormField,
    MultiReferenceField,
    ReferenceField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './user-editor.html',
  styleUrl: './user-editor.scss',
})
export class UserEditor {
  readonly editor = inject(UserEditorState);
  readonly captions = inject(UserFormPresentation);
  readonly guard = viewChild.required(FormCloseGuard);
  readonly title = computed(() =>
    this.captions.text(
      this.editor.mode() === 'create' ? 'add' : this.editor.mode() === 'edit' ? 'edit' : 'view',
    ),
  );
  readonly subtitle = computed(() =>
    this.captions.text(
      this.editor.mode() === 'create'
        ? 'addSubtitle'
        : this.editor.mode() === 'edit'
          ? 'editSubtitle'
          : 'viewSubtitle',
    ),
  );
  readonly showPassword = computed(
    () => this.editor.mode() === 'create' || this.editor.passwordVisible(),
  );
  readonly roleOptions = computed(() => {
    const known = this.editor.choices.roles().map((role) => ({
      value: role.name,
      label: role.name,
    }));
    // A saved role that is no longer offered stays visible so viewing never hides access.
    const extra = this.editor.form
      .roles()
      .value()
      .filter((name) => !known.some((option) => option.value === name))
      .map((name) => ({ value: name, label: name, disabled: true }));
    return [...known, ...extra];
  });
  readonly companyOptions = computed(() => {
    const language = this.captions.locale.language();
    return this.editor.choices.companies().map((company) => ({
      value: company.id,
      label: this.editor.choices.companyName(company.id, language),
      disabled: !company.isActive,
    }));
  });
  readonly defaults = computed<ReferenceSource>(() => {
    const ids = this.editor.form.companyIds().value();
    const query = { scopeKey: this.editor.identity(), search: '' };
    return {
      query,
      kind: 'ready',
      result: {
        query,
        options: this.companyOptions().filter((option) => ids.includes(option.value)),
        hasMore: false,
      },
    };
  });
  readonly feedback = computed(() => {
    const message = this.editor.serverMessage();
    const key = this.editor.feedback();
    return (
      message ||
      (key
        ? this.captions.locale.translate(
            key,
            key.startsWith('users.') || key.startsWith('accountProfile.')
              ? 'platform-auth'
              : 'core',
          )
        : '')
    );
  });
  readonly branchAdminSelected = computed(() =>
    this.editor.form
      .roles()
      .value()
      .some((role) => role.trim().toLowerCase() === 'branch admin'),
  );
  readonly branchAdminNotice = computed(() =>
    branchAccessText(this.captions.locale.language(), 'branchAdminPrompt'),
  );
}
