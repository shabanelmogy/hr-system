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
import { AttendanceAgentDialog } from '../../components/attendance-agent-dialog/attendance-agent-dialog';
import { AttendanceDeviceCredentialsDialog } from '../../components/attendance-device-credentials-dialog/attendance-device-credentials-dialog';
import { AttendanceDeviceEditor } from '../../components/attendance-device-editor/attendance-device-editor';
import { AttendanceNav } from '../../components/attendance-nav/attendance-nav';
import { AttendanceDevicesWorkspace } from '../../state/attendance-devices-workspace';
import type { AttendanceDevice } from '../../types/attendance-device';

@Component({
  selector: 'erp-attendance-devices-page',
  providers: [AttendanceDevicesWorkspace],
  imports: [
    ActionButton,
    AttendanceAgentDialog,
    AttendanceDeviceCredentialsDialog,
    AttendanceDeviceEditor,
    AttendanceNav,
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
  templateUrl: './attendance-devices-page.html',
  styleUrl: './attendance-devices-page.scss',
})
export class AttendanceDevicesPage {
  readonly workspace = inject(AttendanceDevicesWorkspace);
  private readonly locale = inject(LocalizationRuntime);

  readonly view = signal<'grid' | 'cards'>('grid');
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: AttendanceDevice) => row.id;
  readonly label = (row: AttendanceDevice) => row.name;

  readonly views = computed(
    () =>
      [
        { id: 'grid', icon: 'grid', label: this.locale.translate('views.grid') },
        { id: 'cards', icon: 'cards', label: this.locale.translate('views.cards') },
      ] as const,
  );

  readonly columns = computed<readonly CollectionColumn<AttendanceDevice>[]>(() => {
    const isAr = this.locale.language().startsWith('ar');
    return [
      {
        key: 'name',
        header: this.text('deviceName'),
        value: (row) => row.name,
        minWidth: 160,
        flex: 1,
      },
      {
        key: 'provider',
        header: this.text('provider'),
        value: (row) => row.providerId,
        width: 130,
      },
      {
        key: 'host',
        header: this.text('host'),
        value: (row) => `${row.host}:${row.port}`,
        width: 160,
      },
      {
        key: 'branch',
        header: this.text('branchOptional'),
        value: (row) => (isAr ? row.branchNameAr : row.branchNameEn) ?? '—',
        width: 140,
      },
      {
        key: 'agent',
        header: this.text('siteAgent'),
        value: (row) => row.attendanceAgentName ?? this.text('noAgent'),
        width: 150,
      },
      {
        key: 'status',
        header: this.text('connection'),
        value: (row) => this.text(row.enabled ? 'enabled' : 'disabled'),
        width: 120,
      },
    ];
  });

  readonly actions = (row: AttendanceDevice): readonly GridRowAction[] => {
    const list: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.can('edit')) {
      list.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    }
    if (this.workspace.can('editCredentials')) {
      list.push({ id: 'credentials', label: this.text('credentials'), icon: 'lock' });
    }
    if (this.workspace.can('test') && row.enabled) {
      list.push({ id: 'test', label: this.text('testConnection'), icon: 'check' });
    }
    if (this.workspace.can('pullUsers') && row.enabled) {
      list.push({ id: 'pullUsers', label: this.text('pullUsers'), icon: 'team' });
    }
    if (this.workspace.can('pullAttendance') && row.enabled) {
      list.push({ id: 'pullAttendance', label: this.text('pullAttendance'), icon: 'download' });
    }
    if (this.workspace.can('setStatus')) {
      list.push({
        id: row.enabled ? 'disable' : 'enable',
        label: this.locale.translate(row.enabled ? 'actions.disable' : 'actions.enable'),
        icon: row.enabled ? 'close' : 'check',
        tone: row.enabled ? 'danger' : 'success',
      });
    }
    return list;
  };

  constructor() {
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('platform-auth'),
      this.locale.loadNamespace('hr-attendance'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('attendanceDevices.' + key, 'hr-attendance');
  }

  choose(view: string): void {
    if (view === 'grid' || view === 'cards') this.view.set(view);
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.workspace.patch({ search: change.value.slice(0, 200), pageNumber: 1 });
    }
  }

  act(row: AttendanceDevice, action: string): void {
    if (action === 'test') {
      void this.workspace.testConnection(row);
      return;
    }
    if (action === 'pullUsers') {
      void this.workspace.pullUsers(row);
      return;
    }
    if (action === 'pullAttendance') {
      void this.workspace.pullAttendance(row);
      return;
    }
    if (
      action === 'view' ||
      action === 'edit' ||
      action === 'credentials' ||
      action === 'enable' ||
      action === 'disable'
    ) {
      this.workspace.open(action, row);
    }
  }
}
