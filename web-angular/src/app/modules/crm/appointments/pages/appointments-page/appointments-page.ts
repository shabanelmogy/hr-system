import { Component, computed, inject, signal } from '@angular/core';
import {
  ActionButton,
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  CollectionCell,
  CollectionColumnPipe,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  PageHeader,
  RowActions,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearchChange,
  type GridRowAction,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import { AppointmentEditor } from '../../components/appointment-editor/appointment-editor';
import { AppointmentWorkspace } from '../../state/appointment-workspace';
import {
  formatAppointmentBoundary,
  formatMonthLabel,
  type Appointment,
} from '../../types/appointment';

@Component({
  selector: 'erp-appointments-page',
  providers: [AppointmentWorkspace],
  imports: [
    ActionButton,
    AppointmentEditor,
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionCell,
    CollectionColumnPipe,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './appointments-page.html',
  styleUrl: './appointments-page.scss',
})
export class AppointmentsPage {
  readonly workspace = inject(AppointmentWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  readonly view = signal<'grid' | 'cards'>('grid');
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: Appointment) => row.id;
  readonly label = (row: Appointment) => row.text;
  readonly monthLabel = computed(() =>
    formatMonthLabel(this.workspace.anchor(), this.locale.language()),
  );
  readonly views = computed(
    () =>
      [
        { id: 'grid', icon: 'grid', label: this.locale.translate('views.grid') },
        { id: 'cards', icon: 'cards', label: this.locale.translate('views.cards') },
      ] as const,
  );
  readonly columns = computed<readonly CollectionColumn<Appointment>[]>(() => [
    {
      key: 'text',
      header: this.text('titleLabel'),
      value: (row) => row.text,
      minWidth: 180,
      flex: 1,
    },
    {
      key: 'start',
      header: this.text('start'),
      value: (row) => this.formatDate(row.start, row.isAllDay),
      width: 190,
    },
    {
      key: 'end',
      header: this.text('end'),
      value: (row) => this.formatDate(row.end, row.isAllDay),
      width: 190,
    },
    {
      key: 'allDay',
      header: this.text('allDay'),
      value: (row) => (row.isAllDay ? this.text('allDay') : '—'),
      width: 120,
    },
  ]);

  readonly actions = (row: Appointment): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.canEdit()) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.workspace.canDelete()) {
      list.push({
        id: 'delete',
        label: this.locale.translate('actions.delete'),
        icon: 'archive',
        tone: 'danger',
      });
    }
    void row;
    return list;
  };

  constructor() {
    void Promise.all([this.locale.loadNamespace('core'), this.locale.loadNamespace('crm')]);
  }

  text(key: string): string {
    return this.locale.translate('appointments.' + key, 'crm');
  }

  formatDate(iso: string, isAllDay: boolean): string {
    return formatAppointmentBoundary(iso, isAllDay, this.locale.language());
  }

  chooseView(view: string): void {
    if (view === 'grid' || view === 'cards') this.view.set(view);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) this.workspace.search.set(change.value.slice(0, 200));
  }

  act(row: Appointment, action: string): void {
    if (action === 'view' || action === 'edit' || action === 'delete') {
      this.workspace.open(action, row);
    }
  }
}
