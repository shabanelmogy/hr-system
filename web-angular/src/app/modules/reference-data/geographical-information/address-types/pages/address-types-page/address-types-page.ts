import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import {
  LocalizationRuntime,
  UiTextPipe,
} from '../../../../../../platform/localization/public-api';
import { ModuleCatalogState } from '../../../../../../platform/modules/public-api';
import { AuthSession } from '../../../../../../platform/auth/session.public-api';
import { TenantReportView } from '../../../../../reporting/tenant-reports/public-api';
import { tenantReportAllowed } from '../../../../../reporting/tenant-reports/policy.public-api';
import { AddressTypeImport } from '../../components/address-type-import/address-type-import';
import { UnsavedChanges } from '../../../../../../shared/data/public-api';
import {
  CollectionChartView,
  type ChartMetric,
  type ChartDefinition,
} from '../../../../../../shared/ui/charts/public-api';
import {
  ActionButton,
  AppIcon,
  CardList,
  CollectionCardFooter,
  CollectionCardHeader,
  CollectionCardTemplate,
  ConfirmationDialog,
  FeedbackState,
  MyDataGrid,
  OptionSelect,
  PageHeader,
  RowActions,
  StatusBadge,
  type CollectionColumn,
  type CollectionSearch,
  type CollectionSearchChange,
  type CollectionSort,
  type GridRowAction,
  type PageViewOption,
} from '../../../../../../shared/ui/public-api';
import { AddressTypeEditor } from '../../components/address-type-editor/address-type-editor';
import { AddressTypeWorkspace } from '../../state/address-type-workspace';
import {
  addressTypeSearchFields,
  addressTypeSearchOperators,
  addressTypeSortKeys,
  addressTypeStatuses,
  initialAddressTypeQuery,
  type AddressType,
  type AddressTypeListItem,
} from '../../types/address-type';

type View = 'grid' | 'cards' | 'chart' | 'import' | 'report';

@Component({
  selector: 'erp-address-types-page',
  providers: [AddressTypeWorkspace],
  imports: [
    ActionButton,
    AppIcon,
    AddressTypeEditor,
    AddressTypeImport,
    TenantReportView,
    CardList,
    CollectionCardFooter,
    CollectionCardHeader,
    CollectionCardTemplate,
    CollectionChartView,
    ConfirmationDialog,
    FeedbackState,
    MyDataGrid,
    NgTemplateOutlet,
    OptionSelect,
    PageHeader,
    RowActions,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './address-types-page.html',
  styleUrl: './address-types-page.scss',
})
export class AddressTypesPage {
  readonly workspace = inject(AddressTypeWorkspace);
  private readonly locale = inject(LocalizationRuntime);
  private readonly drafts = inject(UnsavedChanges);
  private readonly requestedView = signal<View>('grid');
  private readonly actor = inject(AuthSession).readIdentity;
  private readonly modules = inject(ModuleCatalogState);
  private readonly importer = viewChild(AddressTypeImport);
  private readonly report = viewChild(TenantReportView);
  readonly view = computed(() => {
    const requested = this.requestedView();
    return this.views().some(({ id }) => id === requested) ? requested : 'grid';
  });
  readonly headerActions = computed(() => {
    if (this.view() === 'report') return this.report()?.headerActions() ?? null;
    if (this.view() === 'import') return this.importer()?.headerActions() ?? null;
    return null;
  });
  readonly canReport = computed(() => {
    const modules = this.modules.state();
    return (
      tenantReportAllowed(this.actor()) &&
      modules.kind === 'ready' &&
      modules.modules.some(({ code }) => code === 'reporting')
    );
  });
  readonly reportFilters = computed(() => [
    { key: 'NameAr', label: this.locale.translate('general.nameAr') },
    { key: 'NameEn', label: this.locale.translate('general.nameEn') },
  ]);
  readonly reportFiltersVisible = signal(true);
  readonly filters = signal(false);
  readonly sort = linkedSignal(() => {
    const query = this.workspace.criteria();
    return query.sortBy === initialAddressTypeQuery.sortBy &&
      query.sortDirection === initialAddressTypeQuery.sortDirection
      ? null
      : { field: query.sortBy, direction: query.sortDirection };
  });
  readonly id = (row: AddressTypeListItem) => row.id;
  readonly label = (row: AddressType) =>
    this.locale.language() === 'ar' ? row.nameAr : row.nameEn;
  readonly selectable = (row: AddressTypeListItem) => this.workspace.allowed('archive', row);
  readonly views = computed<readonly PageViewOption<View>[]>(() => [
    { id: 'grid', label: this.locale.translate('views.grid'), icon: 'grid' },
    { id: 'cards', label: this.locale.translate('views.cards'), icon: 'cards' },
    { id: 'chart', label: this.locale.translate('views.chart'), icon: 'chart' },
    ...(this.canReport()
      ? [{ id: 'report', label: this.locale.translate('views.report'), icon: 'report' } as const]
      : []),
    ...(this.workspace.canWrite('create')
      ? [{ id: 'import', label: this.locale.translate('views.import'), icon: 'dataset' } as const]
      : []),
  ]);
  readonly columns = computed<readonly CollectionColumn<AddressTypeListItem>[]>(() => [
    { key: 'id', header: this.locale.translate('general.id'), value: (row) => row.id, width: 76 },
    ...(['nameAr', 'nameEn'] as const).map((key) => ({
      key,
      header: this.locale.translate('general.' + key),
      value: (row: AddressTypeListItem) => row[key],
      sortField: key,
      minWidth: 145,
      flex: 1,
    })),
    {
      key: 'addressesCount',
      header: this.text('addresses'),
      value: (row) => row.addressesCount,
      width: 110,
    },
    {
      key: 'createdOn',
      header: this.locale.translate('general.createdOn'),
      value: (row) => row.createdOn,
      sortField: 'createdOn',
      minWidth: 150,
    },
    {
      key: 'status',
      header: this.text('status.label'),
      value: (row) => this.status(row),
      width: 105,
    },
  ]);
  readonly search = computed<CollectionSearch>(() => ({
    value: this.workspace.criteria().search,
    maxLength: 200,
    placeholder: this.text('searchPlaceHolder'),
    field: {
      label: this.text('search.column'),
      value: this.workspace.criteria().searchField,
      options: addressTypeSearchFields.map((value) => ({
        value,
        label:
          value === 'all'
            ? this.text('search.allColumns')
            : this.locale.translate('general.' + value),
      })),
    },
    operator: {
      label: this.text('search.condition'),
      value: this.workspace.criteria().searchOperator,
      options: addressTypeSearchOperators.map((value) => ({
        value,
        label: this.text('search.operators.' + value),
      })),
    },
  }));
  readonly statuses = computed(() =>
    addressTypeStatuses.map((value) => ({ value, label: this.text('status.' + value) })),
  );
  readonly analytics = computed<{
    metrics: readonly ChartMetric[];
    plots: readonly ChartDefinition[];
  }>(() => {
    const result = this.workspace.source().result;
    const rows = result?.rows ?? [];
    const number = new Intl.NumberFormat(this.locale.language());
    const withAddresses = rows.filter((row) => row.addressesCount > 0).length;
    const initials = new Map<string, number>();
    const months = new Map<string, number>();
    const lengths = [0, 0, 0, 0];
    let arabicNames = 0;
    let englishNames = 0;
    for (const row of rows) {
      const initial = (row.nameEn || row.nameAr).trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(initial) ? initial : '?';
      initials.set(letter, (initials.get(letter) ?? 0) + 1);
      const month = row.createdOn.slice(0, 7);
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) months.set(month, (months.get(month) ?? 0) + 1);
      const length = Math.max(row.nameAr.length, row.nameEn.length);
      const bucket = length <= 5 ? 0 : length <= 10 ? 1 : length <= 15 ? 2 : 3;
      lengths[bucket] = (lengths[bucket] ?? 0) + 1;
      arabicNames += Number(!!row.nameAr.trim());
      englishNames += Number(!!row.nameEn.trim());
    }
    const sortedLetters = [...initials].sort(([left], [right]) => left.localeCompare(right));
    const sortedMonths = [...months].sort(([left], [right]) => left.localeCompare(right));
    const pageLabel = this.text('dashboard.visibleAddressTypes');
    const countLabel = this.text('title');
    const captions = [
      { id: 'total', key: 'totalMatching', value: result?.total ?? 0 },
      { id: 'visible', key: 'visibleAddressTypes', value: rows.length },
      { id: 'linked', key: 'withAddressesOnPage', value: withAddresses },
      { id: 'unlinked', key: 'withoutAddressesOnPage', value: rows.length - withAddresses },
    ];
    return {
      metrics: captions.map(({ id, key, value }) => ({
        id,
        label: this.text('dashboard.' + key),
        value: number.format(value),
        icon: 'chart',
        accent: 'var(--primary)',
      })),
      plots: [
        {
          id: 'initial',
          title: this.text('charts.byInitialLetter'),
          subtitle: pageLabel,
          kind: 'bar',
          labels: sortedLetters.map(([letter]) => letter),
          series: [{ name: countLabel, values: sortedLetters.map(([, count]) => count) }],
        },
        {
          id: 'language',
          title: this.text('charts.languageDistribution'),
          subtitle: pageLabel,
          kind: 'bar',
          labels: ['nameAr', 'nameEn'].map((key) => this.locale.translate('general.' + key)),
          series: [{ name: countLabel, values: [arabicNames, englishNames] }],
        },
        {
          id: 'length',
          title: this.text('charts.nameLength'),
          subtitle: pageLabel,
          kind: 'bar',
          labels: ['≤5', '6–10', '11–15', '>15'],
          series: [{ name: countLabel, values: lengths }],
        },
        {
          id: 'timeline',
          title: this.text('charts.timeline'),
          subtitle: pageLabel,
          kind: 'area',
          labels: sortedMonths.map(([month]) => month),
          series: [{ name: countLabel, values: sortedMonths.map(([, count]) => count) }],
        },
      ],
    };
  });
  readonly lifecycle = computed(() => {
    const action = this.workspace.entry()?.action;
    return action === 'archive' || action === 'restore' || action === 'bulkArchive' ? action : null;
  });
  readonly actions = (row: AddressTypeListItem): readonly GridRowAction[] => {
    const actions: GridRowAction[] = [
      { id: 'view', label: this.locale.translate('actions.view'), icon: 'view' },
    ];
    if (this.workspace.allowed('edit', row))
      actions.push({ id: 'edit', label: this.locale.translate('actions.edit'), icon: 'edit' });
    const action = row.isDeleted ? 'restore' : 'archive';
    if (this.workspace.allowed(action, row))
      actions.push({
        id: action,
        label: this.locale.translate('actions.' + action),
        icon: action,
        tone: row.isDeleted ? 'success' : 'danger',
      });
    return actions;
  };

  constructor() {
    void this.locale.loadNamespace('reference-address-types');
  }

  async choose(value: string): Promise<void> {
    const next = this.views().find(({ id }) => id === value)?.id;
    if (!next || next === this.view() || this.workspace.entry()) return;
    const stamp = this.drafts.stamp();
    if ((await this.drafts.request('address-types:view')) && this.drafts.matches(stamp)) {
      this.workspace.selected.set([]);
      this.requestedView.set(next);
    }
  }

  toggleFilters(): void {
    const filters = this.view() === 'report' ? this.reportFiltersVisible : this.filters;
    filters.update((visible) => !visible);
  }

  refresh(): void {
    if (this.view() === 'report') this.report()?.catalog.refresh();
    else this.workspace.read.refresh();
  }

  changeSearch(change: CollectionSearchChange): void {
    if ('value' in change)
      this.workspace.patch({ search: change.value.slice(0, 200), pageNumber: 1 });
    else if ('field' in change) {
      const searchField = addressTypeSearchFields.find((value) => value === change.field);
      if (searchField) this.workspace.patch({ searchField, pageNumber: 1 });
    } else {
      const searchOperator = addressTypeSearchOperators.find((value) => value === change.operator);
      if (searchOperator) this.workspace.patch({ searchOperator, pageNumber: 1 });
    }
  }

  changeStatus(value: string): void {
    const status = addressTypeStatuses.find((option) => option === value);
    if (status) this.workspace.patch({ status, pageNumber: 1 });
  }

  resetCriteria(): void {
    this.workspace.patch({
      ...initialAddressTypeQuery,
      pageSize: this.workspace.criteria().pageSize,
    });
    this.sort.set(null);
  }

  changeSort(sort: CollectionSort | null): void {
    const key = addressTypeSortKeys.find((value) => value === sort?.field);
    if (sort && !key) return;
    this.workspace.patch({
      sortBy: key ?? initialAddressTypeQuery.sortBy,
      sortDirection: sort?.direction ?? initialAddressTypeQuery.sortDirection,
      pageNumber: 1,
    });
    this.sort.set(sort && key ? { field: key, direction: sort.direction } : null);
  }

  act(row: AddressTypeListItem, action: string): void {
    if (action === 'view' || action === 'edit' || action === 'archive' || action === 'restore')
      this.workspace.open(action, row.id);
  }

  status(row: AddressTypeListItem): string {
    return this.text(row.isDeleted ? 'status.archived' : 'status.active');
  }

  detailLabel(): string {
    const row = this.workspace.row();
    return row ? this.label(row) : '';
  }

  text(key: string): string {
    return this.locale.translate('addressTypes.' + key, 'reference-address-types');
  }
}
