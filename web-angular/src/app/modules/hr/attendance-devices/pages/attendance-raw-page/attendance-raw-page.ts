import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { map, type Observable } from 'rxjs';
import {
  MyDataGrid,
  PageHeader,
  type CollectionColumn,
  type CollectionSearchChange,
  type CollectionSource,
} from '../../../../../shared/ui/public-api';
import { createScopedRead } from '../../../../../shared/data/public-api';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import { AttendanceNav } from '../../components/attendance-nav/attendance-nav';
import { attendanceRawAllowed } from '../../policy.public-api';
import { AttendanceDeviceService } from '../../services/attendance-device-service';
import type {
  AttendanceRawKind,
  PullRun,
  RawAttendancePunch,
  RawDeviceUser,
} from '../../types/attendance-device';

type RawRow = RawDeviceUser | RawAttendancePunch | PullRun;
type RawPage = {
  items: readonly RawRow[];
  metaData: { totalCount: number; totalPages: number; hasNext: boolean };
};

@Component({
  selector: 'erp-attendance-raw-page',
  imports: [AttendanceNav, MyDataGrid, PageHeader],
  templateUrl: './attendance-raw-page.html',
  styleUrl: './attendance-raw-page.scss',
})
export class AttendanceRawPage {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthSession);
  private readonly service = inject(AttendanceDeviceService);
  private readonly locale = inject(LocalizationRuntime);

  readonly kind = signal<AttendanceRawKind>('users');
  readonly pageNumber = linkedSignal<string, number>({
    source: () => `${this.auth.readIdentity()?.companyId ?? ''}:${this.kind()}`,
    computation: () => 1,
  });
  readonly pageSize = signal(10);
  readonly search = linkedSignal<string, string>({
    source: () => `${this.auth.readIdentity()?.companyId ?? ''}:${this.kind()}`,
    computation: () => '',
  });
  readonly pageSizes = [10, 25, 50] as const;
  readonly id = (row: RawRow) => row.id;
  readonly label = (row: RawRow) => ('externalCode' in row ? row.externalCode : row.operationId);

  readonly read = createScopedRead(
    computed(() => {
      const actor = this.auth.readIdentity();
      if (!actor) return null;
      return {
        actor,
        kind: this.kind(),
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        search: this.search(),
      };
    }),
    ({ actor }) => attendanceRawAllowed(actor),
    ({ kind, pageNumber, pageSize, search }): Observable<RawPage> => {
      if (kind === 'users') {
        return this.service
          .rawUsers({ pageNumber, pageSize, search })
          .pipe(map((page): RawPage => page));
      }
      if (kind === 'punches') {
        return this.service
          .rawPunches({ pageNumber, pageSize, externalCode: search })
          .pipe(map((page): RawPage => page));
      }
      return this.service.pullRuns({ pageNumber, pageSize }).pipe(map((page): RawPage => page));
    },
  );

  readonly source = computed<CollectionSource<RawRow>>(() => {
    const query = {
      scopeKey: `attendance-raw:${this.kind()}:${this.auth.readIdentity()?.companyId ?? ''}`,
      criteriaKey: `${this.pageNumber()}|${this.pageSize()}|${this.search()}`,
      pageIndex: this.pageNumber() - 1,
      pageSize: this.pageSize(),
    };
    const state = this.read.state();
    return state.kind === 'ready'
      ? {
          kind: 'ready',
          query,
          result: {
            query,
            rows: state.data.items,
            total: state.data.metaData.totalCount,
            hasNextPage: state.data.metaData.hasNext,
          },
        }
      : { query, kind: state.kind };
  });

  readonly title = computed(() =>
    this.text(
      this.kind() === 'users'
        ? 'rawDeviceUsers'
        : this.kind() === 'punches'
          ? 'rawAttendancePunches'
          : 'devicePullRuns',
    ),
  );

  readonly columns = computed<readonly CollectionColumn<RawRow>[]>(() => {
    const kind = this.kind();
    if (kind === 'users') {
      return [
        {
          key: 'externalCode',
          header: this.text('externalCodeSearch'),
          value: (row) => ('externalCode' in row ? row.externalCode : ''),
          width: 140,
        },
        {
          key: 'name',
          header: this.text('deviceName'),
          value: (row) => ('name' in row ? (row.name ?? '—') : ''),
          minWidth: 150,
          flex: 1,
        },
        {
          key: 'device',
          header: this.text('device'),
          value: (row) => ('deviceName' in row ? row.deviceName : String(row.deviceId)),
          width: 150,
        },
        {
          key: 'pulledAtUtc',
          header: this.text('from'),
          value: (row) => ('pulledAtUtc' in row ? row.pulledAtUtc : ''),
          width: 190,
        },
      ];
    }
    if (kind === 'punches') {
      return [
        {
          key: 'externalCode',
          header: this.text('externalCodeSearch'),
          value: (row) => ('externalCode' in row ? row.externalCode : ''),
          width: 140,
        },
        {
          key: 'device',
          header: this.text('device'),
          value: (row) => ('deviceName' in row ? row.deviceName : String(row.deviceId)),
          width: 150,
        },
        {
          key: 'occurredAtUtc',
          header: this.text('from'),
          value: (row) => ('occurredAtUtc' in row ? row.occurredAtUtc : ''),
          minWidth: 190,
          flex: 1,
        },
      ];
    }
    return [
      {
        key: 'operationType',
        header: this.text('provider'),
        value: (row) => ('operationType' in row ? row.operationType : ''),
        width: 140,
      },
      {
        key: 'status',
        header: this.text('connection'),
        value: (row) => ('status' in row ? row.status : ''),
        width: 130,
      },
      {
        key: 'startedAtUtc',
        header: this.text('from'),
        value: (row) => ('startedAtUtc' in row ? row.startedAtUtc : ''),
        minWidth: 190,
        flex: 1,
      },
      {
        key: 'counts',
        header: this.text('pullRuns'),
        value: (row) => ('insertedCount' in row ? `${row.insertedCount}/${row.readCount}` : ''),
        width: 120,
      },
    ];
  });

  constructor() {
    const rawKind = this.route.snapshot.data['kind'] as string | undefined;
    if (rawKind === 'users' || rawKind === 'punches' || rawKind === 'pull-runs') {
      this.kind.set(rawKind);
    }
    void Promise.all([
      this.locale.loadNamespace('core'),
      this.locale.loadNamespace('hr-attendance'),
    ]);
  }

  text(key: string): string {
    return this.locale.translate('attendanceDevices.' + key, 'hr-attendance');
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change) {
      this.search.set(change.value.slice(0, 200));
      this.pageNumber.set(1);
    }
  }
}
