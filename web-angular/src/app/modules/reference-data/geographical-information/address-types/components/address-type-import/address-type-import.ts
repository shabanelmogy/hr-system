import { Component, computed, inject, linkedSignal, output, viewChild } from '@angular/core';
import {
  LocalizationRuntime,
  UiTextPipe,
} from '../../../../../../platform/localization/public-api';
import {
  downloadSpreadsheetBlob,
  type ImportRowStatus,
} from '../../../../../../shared/data/spreadsheet-public-api';
import {
  FeedbackState,
  MyDataGrid,
  SpreadsheetImportPanel,
  type CollectionColumn,
  type CollectionSource,
} from '../../../../../../shared/ui/public-api';
import { AddressTypeImportState } from '../../state/address-type-import-state';

type ImportRow = ReturnType<AddressTypeImportState['rows']>[number];

@Component({
  selector: 'erp-address-type-import',
  providers: [AddressTypeImportState],
  imports: [FeedbackState, MyDataGrid, SpreadsheetImportPanel, UiTextPipe],
  templateUrl: './address-type-import.html',
  styleUrl: './address-type-import.scss',
})
export class AddressTypeImport {
  readonly review = output<void>();
  readonly state = inject(AddressTypeImportState);
  private readonly locale = inject(LocalizationRuntime);
  private readonly panel = viewChild(SpreadsheetImportPanel);
  readonly headerActions = computed(() => this.panel()?.actionsTemplate() ?? null);
  readonly page = linkedSignal(() => {
    this.state.file();
    return { pageIndex: 0, pageSize: 10 };
  });
  readonly id = (row: ImportRow) => row.number;
  readonly label = (row: ImportRow) =>
    row.draft[this.locale.language() === 'ar' ? 'nameAr' : 'nameEn'];
  readonly counts = computed(() => {
    const counts: Partial<Record<ImportRowStatus, number>> = {};
    for (const row of this.state.rows()) counts[row.status] = (counts[row.status] ?? 0) + 1;
    return counts;
  });
  readonly source = computed<CollectionSource<ImportRow>>(() => {
    const rows = this.state.rows();
    const { pageIndex, pageSize } = this.page();
    const query = {
      scopeKey: 'address-type-import',
      criteriaKey: this.state.file(),
      pageIndex,
      pageSize,
    };
    return {
      kind: 'ready',
      query,
      result: {
        query,
        rows: rows.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
        total: rows.length,
        hasNextPage: (pageIndex + 1) * pageSize < rows.length,
      },
    };
  });
  readonly columns = computed<readonly CollectionColumn<ImportRow>[]>(() => [
    { key: 'row', header: this.text('imports.row'), value: (row) => row.number, width: 74 },
    {
      key: 'nameAr',
      header: this.text('general.nameAr'),
      value: (row) => row.draft.nameAr,
      minWidth: 140,
    },
    {
      key: 'nameEn',
      header: this.text('general.nameEn'),
      value: (row) => row.draft.nameEn,
      minWidth: 140,
    },
    {
      key: 'status',
      header: this.text('imports.status'),
      value: (row) => this.text('imports.' + row.status),
      minWidth: 120,
    },
    {
      key: 'issue',
      header: this.text('imports.errorDetails'),
      value: (row) => (row.issue ? this.text(row.issue) : ''),
      minWidth: 210,
    },
  ]);

  async download(): Promise<void> {
    const blob = await this.state.template();
    if (blob) downloadSpreadsheetBlob(blob, 'address-types-import-template.xlsx');
  }

  text(key: string): string {
    if (!key) return '';
    return this.locale.translate(
      key,
      key.startsWith('addressTypes.') ? 'reference-address-types' : 'core',
      {
        count: key.endsWith('minLength') ? 2 : 100,
        ...this.state.details(),
      },
    );
  }
}
