import { Component, computed, inject, signal } from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ActionButton,
  CardList,
  CollectionCardTemplate,
  CollectionCardHeader,
  CollectionCardFooter,
  CollectionEmptyTemplate,
  CollectionCell,
  CollectionColumnPipe,
  CopyButton,
  DateField,
  DialogPanel,
  FeedbackState,
  InertHtmlPreview,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RecordSummary,
  StatusBadge,
  TextField,
  type CollectionColumn,
  type GridRowAction,
} from '../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../localization/public-api';
import { MessageLogWorkspace } from '../../state/message-log-workspace';
import { messageStatus, messageTemplate, type MessageLog } from '../../types/message-log';

@Component({
  selector: 'erp-message-logs-page',
  imports: [
    ActionButton,
    CardList,
    CollectionCardTemplate,
    CollectionCardHeader,
    CollectionCardFooter,
    CollectionEmptyTemplate,
    CollectionCell,
    CollectionColumnPipe,
    CopyButton,
    DateField,
    DialogPanel,
    FeedbackState,
    InertHtmlPreview,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    PageHeader,
    RecordSummary,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  providers: [MessageLogWorkspace],
  templateUrl: './message-logs-page.html',
  styleUrl: './message-logs-page.scss',
})
export class MessageLogsPage {
  readonly workspace = inject(MessageLogWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  private readonly document = inject(DOCUMENT);
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly filtersOpen = signal(false);
  readonly id = (row: MessageLog) => row.id;
  readonly name = (row: MessageLog) => row.subject || this.text('templates.' + row.templateId);
  readonly status = (row: MessageLog) => this.text('statuses.' + row.status);
  readonly search = computed(() => ({
    value: this.workspace.search(),
    placeholder: this.text('search'),
    maxLength: 200,
  }));
  readonly statuses = computed(() => this.options(messageStatus.options, 'statuses'));
  readonly templates = computed(() => this.options(messageTemplate.options, 'templates'));
  readonly actions = (): readonly GridRowAction[] => [
    { id: 'view', label: this.text('details'), icon: 'view' },
  ];
  readonly copyDetails = (): string | null => {
    const detail = this.workspace.detail.state();
    if (detail.kind !== 'ready') return null;
    const content = this.document.createElement('template');
    content.innerHTML = detail.data.snapshotHtml ?? '';
    for (const block of content.content.querySelectorAll('p,h1,h2,h3,li,blockquote'))
      block.append(this.document.createTextNode('\n'));
    const snapshot = content.content.textContent?.trim() || this.text('noSnapshot');
    const fields = this.detailFields(detail.data.entry).map(
      ({ label, value }) => label + ': ' + value,
    );
    return [...fields, '', this.text('snapshot'), snapshot].join('\n');
  };
  readonly views = computed(() => [
    { id: 'grid', label: this.locale.translate('views.grid'), icon: 'grid' as const },
    { id: 'cards', label: this.locale.translate('views.cards'), icon: 'cards' as const },
  ]);
  readonly columns = computed<readonly CollectionColumn<MessageLog>[]>(() => [
    {
      key: 'started',
      header: this.text('started'),
      minWidth: 180,
      value: (row) => this.date(row.startedOnUtc),
    },
    { key: 'type', header: this.text('type'), width: 95, value: () => this.text('email') },
    {
      key: 'template',
      header: this.text('template'),
      minWidth: 165,
      value: (row) => this.text('templates.' + row.templateId),
    },
    { key: 'subject', header: this.text('subject'), minWidth: 210, flex: 1, value: this.name },
    {
      key: 'recipient',
      header: this.text('recipient'),
      minWidth: 205,
      value: (row) => row.recipient,
    },
    { key: 'status', header: this.text('status'), minWidth: 155, value: this.status },
    { key: 'cause', header: this.text('cause'), minWidth: 145, value: (row) => this.cause(row) },
    {
      key: 'duration',
      header: this.text('duration'),
      minWidth: 120,
      value: (row) => row.durationMs,
    },
  ]);
  constructor() {
    void this.locale.loadNamespace('platform-messages');
  }

  text(key: string): string {
    return this.locale.translate('messageLogs.' + key, 'platform-messages');
  }
  date(value: string): string {
    return new Date(value).toLocaleString(this.locale.language());
  }
  cause(row: MessageLog): string {
    return row.cause ? this.text('causes.' + row.cause) : this.text('notAvailable');
  }
  cardFields(row: MessageLog) {
    return this.fields([
      ['recipient', row.recipient],
      ['template', this.text('templates.' + row.templateId)],
      ['cause', this.cause(row)],
      ['duration', row.durationMs],
    ]);
  }
  detailFields(row: MessageLog) {
    return this.fields([
      ['subject', row.subject],
      ['recipient', row.recipient],
      ['type', this.text('email')],
      ['template', this.text('templates.' + row.templateId)],
      ['language', this.text('languages.' + row.language)],
      ['started', this.date(row.startedOnUtc)],
      ['startedUtc', row.startedOnUtc],
      ['completed', row.completedOnUtc ? this.date(row.completedOnUtc) : null],
      ['duration', row.durationMs],
      ['status', this.status(row)],
      ['phase', this.text('phases.' + row.phase)],
      ['cause', this.cause(row)],
      ['smtpCode', row.smtpStatusCode],
      ['correlation', row.correlationId],
    ]);
  }
  changeStatus(value: unknown): void {
    const status = messageStatus.safeParse(value);
    if (status.success || value === '')
      this.workspace.patch({ status: status.success ? status.data : '' });
  }
  changeTemplate(value: unknown): void {
    const template = messageTemplate.safeParse(value);
    if (template.success || value === '')
      this.workspace.patch({ template: template.success ? template.data : '' });
  }
  changeView(value: string): void {
    if (value === 'grid' || value === 'cards') this.view.set(value);
  }
  private options(values: readonly string[], group: string) {
    return [
      { value: '', label: this.text('all') },
      ...values.map((value) => ({ value, label: this.text(group + '.' + value) })),
    ];
  }
  private fields(values: readonly (readonly [string, string | number | null])[]) {
    return values.map(([key, value]) => ({
      id: key,
      label: this.text(key),
      value: String(value ?? this.text('notAvailable')),
    }));
  }
}
