import { Component, computed, effect, type ElementRef, inject, viewChild } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import {
  ActionButton,
  AppIcon,
  DialogPanel,
  FeedbackState,
  FileField,
  FormCloseGuard,
  FormContainer,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { TenantCrystalReportManagerState } from '../../state/tenant-crystal-report-manager-state';

@Component({
  selector: 'erp-tenant-crystal-report-create-dialog',
  imports: [
    ActionButton,
    AppIcon,
    DialogPanel,
    FeedbackState,
    FileField,
    FormCloseGuard,
    FormContainer,
    FormField,
    OptionSelect,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './tenant-crystal-report-create-dialog.html',
  styleUrl: './tenant-crystal-report-create-dialog.scss',
})
export class TenantCrystalReportCreateDialog {
  readonly state = inject(TenantCrystalReportManagerState);
  private readonly locale = inject(LocalizationRuntime);
  readonly closeGuard = viewChild.required(FormCloseGuard);
  private readonly entitySelectHost = viewChild<ElementRef<HTMLDivElement>>('entitySelectWrap');

  readonly entityOptions = computed(() =>
    this.state.entities().map((entity) => ({
      value: entity.entityKey,
      label: this.state.entityLabel(entity.entityKey),
    })),
  );

  readonly messages = computed(() => ({
    entityRequired: this.locale.translate('crystalReports.validation.entityRequired', 'reporting'),
    descriptionLength: this.locale.translate(
      'crystalReports.validation.descriptionLength',
      'reporting',
    ),
    fileRequired: this.locale.translate('crystalReports.validation.fileRequired', 'reporting'),
    invalidFile: this.locale.translate('crystalReports.fileHint', 'reporting'),
  }));

  readonly entityError = computed(() => {
    const field = this.state.createForm.entityKey();
    if (!field.touched() || !field.invalid()) return null;
    return this.messages().entityRequired;
  });

  readonly entitiesFailed = computed(() => this.state.entitiesRead.state().kind === 'error');
  readonly entitiesLoading = computed(() => this.state.entitiesRead.state().kind === 'loading');
  readonly errorFeedback = computed(() => {
    const feedback = this.state.feedback();
    return feedback?.tone === 'error' ? feedback.message : '';
  });

  constructor() {
    effect(() => {
      if (!this.entityError()) return;
      const trigger =
        this.entitySelectHost()?.nativeElement.querySelector<HTMLElement>('[role="combobox"]');
      if (trigger && document.activeElement?.closest('erp-file-field') == null) {
        trigger.focus();
      }
    });
  }
}
