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
import { UserFormPresentation } from '../../../users/assignment.public-api';
import { InvitationWorkspace } from '../../state/invitation-workspace';

@Component({
  selector: 'erp-invitation-editor',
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
  templateUrl: './invitation-editor.html',
  styleUrl: './invitation-editor.scss',
})
export class InvitationEditor {
  readonly workspace = inject(InvitationWorkspace);
  readonly captions = inject(UserFormPresentation);
  readonly guard = viewChild.required(FormCloseGuard);
  readonly locked = computed(
    () => this.workspace.pending() || this.workspace.uncertain() || !this.workspace.canCreate(),
  );
  readonly roleOptions = computed(() =>
    this.workspace.choices.roleNames().map((name) => ({
      value: name,
      label: name,
    })),
  );
  readonly companyOptions = computed(() =>
    this.workspace.choices.companies().map((company) => ({
      value: company.id,
      label: this.workspace.choices.companyName(company.id, this.captions.locale.language()),
      disabled: !company.isActive,
    })),
  );
  readonly defaults = computed<ReferenceSource>(() => {
    const ids = this.workspace.form.companyIds().value();
    const query = { scopeKey: this.workspace.identity(), search: '' };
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
    const key = this.workspace.errorKey();
    return (
      this.workspace.serverMessage() ||
      (key
        ? this.captions.locale.translate(
            key,
            key.startsWith('accountProfile.') ? 'platform-auth' : 'core',
          )
        : '')
    );
  });
}
