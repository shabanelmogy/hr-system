import { Component, computed, inject, signal } from '@angular/core';
import {
  CollectionCell,
  CollectionColumnPipe,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  StatusBadge,
  type CollectionColumn,
  type GridRowAction,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { EmailTemplateDialog } from '../../components/email-template-dialog/email-template-dialog';
import { EmailTemplateEditor } from '../../state/email-template-editor';
import { EmailTemplateList } from '../../state/email-template-list';
import type { EmailTemplate } from '../../types/email-template';

@Component({
  selector: 'erp-email-templates-page',
  imports: [
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    EmailTemplateDialog,
    FeedbackState,
    MyDataGrid,
    OptionSelect,
    PageHeader,
    StatusBadge,
    UiTextPipe,
  ],
  providers: [EmailTemplateList, EmailTemplateEditor],
  templateUrl: './email-templates-page.html',
  styleUrl: './email-templates-page.scss',
})
export class EmailTemplatesPage {
  readonly list = inject(EmailTemplateList);
  readonly editor = inject(EmailTemplateEditor);
  private readonly locale = inject(LocalizationRuntime);
  readonly filters = signal(false);
  readonly id = (row: EmailTemplate) => row.id;
  readonly name = (row: EmailTemplate) =>
    this.locale.language() === 'ar' ? row.nameAr : row.nameEn;
  readonly status = (row: EmailTemplate) => this.text(row.isCustomized ? 'customized' : 'default');
  readonly languages = computed(() => [
    { value: 'en', label: this.text('english') },
    { value: 'ar', label: this.text('arabic') },
  ]);
  readonly statuses = computed(() => [
    { value: 'all', label: this.text('all') },
    { value: 'default', label: this.text('default') },
    { value: 'customized', label: this.text('customized') },
  ]);
  readonly columns = computed<readonly CollectionColumn<EmailTemplate>[]>(() => [
    { key: 'name', header: this.text('template'), minWidth: 170, flex: 1, value: this.name },
    {
      key: 'subject',
      header: this.text('subject'),
      minWidth: 230,
      flex: 2,
      value: (row) => row.subject,
    },
    { key: 'status', header: this.text('status'), width: 165, value: this.status },
  ]);
  readonly actions = (row: EmailTemplate): readonly GridRowAction[] => [
    { id: 'view', label: this.text('view'), icon: 'view' },
    ...(this.editor.allowed('edit')
      ? [{ id: 'edit', label: this.text('edit'), icon: 'edit' } as const]
      : []),
    ...(this.editor.allowed('reset') && row.isCustomized
      ? [{ id: 'reset', label: this.text('reset'), icon: 'reset' } as const]
      : []),
  ];

  text(key: string): string {
    return this.locale.translate('emailTemplates.' + key);
  }
}
