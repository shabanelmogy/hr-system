import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  ActionButton,
  DialogPanel,
  FormCloseGuard,
  FormContainer,
  InertHtmlPreview,
  TextField,
} from '../../../../shared/ui/public-api';
import {
  RichTextField,
  type RichTextInsertion,
} from '../../../../shared/ui/forms/rich-text.public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { EmailTemplateEditor } from '../../state/email-template-editor';

@Component({
  selector: 'erp-email-template-dialog',
  imports: [
    ActionButton,
    DialogPanel,
    FormCloseGuard,
    FormContainer,
    FormField,
    InertHtmlPreview,
    RichTextField,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './email-template-dialog.html',
  styleUrl: './email-template-dialog.scss',
})
export class EmailTemplateDialog {
  readonly editor = inject(EmailTemplateEditor);
  readonly locale = inject(LocalizationRuntime);
  readonly guard = viewChild.required(FormCloseGuard);
  private readonly container = viewChild(FormContainer);
  private readonly previewRegion = viewChild<ElementRef<HTMLElement>>('previewRegion');
  readonly dialog = computed(() => {
    const target = this.editor.active();
    return target?.intent === 'reset' ? null : target;
  });
  readonly subjectVariables = computed(
    () => this.dialog()?.row.variables.filter((item) => item.subjectAllowed) ?? [],
  );
  readonly insertions = computed<readonly RichTextInsertion[]>(
    () =>
      this.dialog()?.row.variables.map((item) => ({
        value: item.token,
        label: item.token,
        ...(!item.subjectAllowed ? { linkText: this.text('actionButton') } : {}),
      })) ?? [],
  );
  readonly preview = computed(() => {
    const snapshot = this.editor.snapshot();
    const draft = this.editor.form().value();
    return snapshot &&
      snapshot.draft.subject === draft.subject &&
      snapshot.draft.body === draft.body
      ? snapshot.preview
      : null;
  });

  constructor() {
    afterRenderEffect(() => {
      const region = this.previewRegion()?.nativeElement;
      if (region) {
        region.scrollIntoView({ block: 'nearest' });
        region.focus({ preventScroll: true });
      }
    });
  }

  text(key: string): string {
    return this.locale.translate('emailTemplates.' + key);
  }

  addToSubject(token: string): void {
    if (
      !this.editor.editable() ||
      this.editor.pending() ||
      !this.subjectVariables().some((item) => item.token === token)
    )
      return;
    const field = this.editor.form.subject();
    field.value.set([field.value().trimEnd(), token].filter(Boolean).join(' '));
  }

  sampleSubject(): void {
    const row = this.dialog()?.row;
    if (!row || !this.editor.editable() || this.editor.pending()) return;
    this.editor.form
      .subject()
      .value.set(
        row.language === 'ar'
          ? 'رسالة تجريبية إلى {FIRST_NAME}'
          : 'A sample message for {FIRST_NAME}',
      );
  }

  async preparePreview(): Promise<void> {
    await this.editor.preview();
    if (this.editor.form().invalid()) this.container()?.revealErrors();
  }
}
