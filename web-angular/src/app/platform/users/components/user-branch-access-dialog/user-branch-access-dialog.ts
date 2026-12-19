import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DialogPanel,
  FeedbackState,
  FormCloseGuard,
  MultiReferenceField,
  OptionSelect,
  type CloseConsent,
  type FieldMessages,
  type ReferenceId,
  type ReferenceOption,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import {
  branchAccessText,
  type BranchAccessCaptionKey,
} from '../../presentation/user-branch-access-presentation';
import { UserBranchAccessState } from '../../state/user-branch-access-state';

@Component({
  selector: 'erp-user-branch-access-dialog',
  imports: [
    ActionButton,
    DialogPanel,
    FeedbackState,
    FormCloseGuard,
    FormField,
    MultiReferenceField,
    OptionSelect,
    UiTextPipe,
  ],
  templateUrl: './user-branch-access-dialog.html',
  styleUrl: './user-branch-access-dialog.scss',
})
export class UserBranchAccessDialog {
  readonly state = inject(UserBranchAccessState);
  private readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);
  private readonly branchModel = signal<{ branchIds: number[] }>({ branchIds: [] });
  readonly branchForm = form(this.branchModel);
  readonly messages = computed<FieldMessages>(() => ({
    required: this.label('branchesRequired'),
  }));
  readonly modeOptions = computed(() => [
    { value: 'AllBranches', label: this.label('allBranches') },
    { value: 'SelectedBranches', label: this.label('selectedBranches') },
  ]);
  readonly branchOptions = computed<readonly ReferenceOption[]>(() => {
    const isAr = this.locale.language().startsWith('ar');
    return this.state.availableBranches().map((branch) => ({
      value: branch.branchId,
      label: `${branch.code} — ${isAr ? branch.nameAr : branch.nameEn}`,
      disabled: !branch.isActive,
    }));
  });
  readonly identity = computed(() => this.state.target()?.id ?? 'branch-access');
  readonly revision = computed(() => this.state.record()?.revision ?? 0);
  readonly locked = computed(() => !this.state.canEdit() || this.state.pending());
  readonly description = computed(() => {
    const user = this.state.target();
    return user ? `${user.userName} — ${this.label('subtitle')}` : this.label('subtitle');
  });

  constructor() {
    effect(() => {
      const ids = [...this.state.selectedBranchIds()];
      this.branchModel.set({ branchIds: ids });
    });
  }

  label(key: BranchAccessCaptionKey): string {
    return branchAccessText(this.locale.language(), key);
  }

  changeMode(value: string): void {
    if (value === 'AllBranches' || value === 'SelectedBranches') {
      this.state.setMode(value);
    }
  }

  changeBranches(values: readonly ReferenceId[]): void {
    const ids = values
      .map((value) => (typeof value === 'number' ? value : Number(value)))
      .filter((id) => Number.isInteger(id) && id > 0);
    this.state.setBranchIds(ids);
  }

  onSave(): void {
    this.state.save();
  }

  onClosed(consent: CloseConsent): void {
    if (
      !this.state.active() ||
      this.state.pending() ||
      consent.identity !== this.identity() ||
      consent.revision !== this.revision()
    ) {
      return;
    }
    this.state.close();
  }
}
