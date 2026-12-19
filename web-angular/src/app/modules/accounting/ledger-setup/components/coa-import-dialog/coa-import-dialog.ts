import { Component, computed, inject, input, output, signal } from '@angular/core';
import * as XLSX from 'xlsx';
import {
  ActionButton,
  AppIcon,
  createLocalCollection,
  DialogPanel,
  FileField,
  MyDataGrid,
  type CollectionColumn,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountCurrencyPolicy,
  AccountType,
  ImportAccountRow,
  ManualPostingPolicy,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

@Component({
  selector: 'erp-coa-import-dialog',
  imports: [ActionButton, AppIcon, DialogPanel, FileField, MyDataGrid, UiTextPipe],
  templateUrl: './coa-import-dialog.html',
  styleUrl: './coa-import-dialog.scss',
})
export class CoaImportDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<readonly ImportAccountRow[]>();
  readonly closed = output<void>();

  readonly file = signal<File | null>(null);
  readonly rows = signal<readonly ImportAccountRow[]>([]);
  readonly parseError = signal('');
  readonly pageSizes = [5, 10, 25] as const;

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly rowId = (row: ImportAccountRow) => row.code;
  readonly rowLabel = (row: ImportAccountRow) => `${row.code} — ${row.nameEn}`;

  readonly previewCollection = createLocalCollection<ImportAccountRow>({
    rows: () => this.rows(),
    scopeKey: () => this.file()?.name ?? 'empty',
    pageSizes: this.pageSizes,
    sortValues: {
      code: (row) => row.code,
      nameEn: (row) => row.nameEn,
      nameAr: (row) => row.nameAr,
      parentCode: (row) => row.parentCode ?? '',
      accountType: (row) => row.accountType,
    },
  });

  readonly previewColumns = computed<readonly CollectionColumn<ImportAccountRow>[]>(() => [
    { key: 'code', header: this.copy().importDialog.columns.code, value: (row) => row.code },
    { key: 'nameEn', header: this.copy().importDialog.columns.nameEn, value: (row) => row.nameEn },
    { key: 'nameAr', header: this.copy().importDialog.columns.nameAr, value: (row) => row.nameAr },
    {
      key: 'parentCode',
      header: this.copy().importDialog.columns.parentCode,
      value: (row) => row.parentCode ?? '—',
    },
    {
      key: 'accountType',
      header: this.copy().importDialog.columns.accountType,
      value: (row) => this.copy().accountTypes[row.accountType],
    },
    {
      key: 'allowPosting',
      header: this.copy().importDialog.columns.allowPosting,
      value: (row) => (row.allowPosting ? '✓' : '—'),
    },
  ]);

  downloadTemplate(): void {
    const sample = [
      {
        Code: '1',
        NameAr: 'الأصول',
        NameEn: 'Assets',
        ParentCode: '',
        AccountType: 1,
        AllowPosting: false,
        ManualPostingPolicy: 1,
        CurrencyPolicy: 1,
        SpecificCurrencyCode: '',
      },
      {
        Code: '11',
        NameAr: 'الأصول المتداولة',
        NameEn: 'Current Assets',
        ParentCode: '1',
        AccountType: 1,
        AllowPosting: false,
        ManualPostingPolicy: 1,
        CurrencyPolicy: 1,
        SpecificCurrencyCode: '',
      },
      {
        Code: '1101',
        NameAr: 'الخزينة الرئيسية',
        NameEn: 'Main Cash',
        ParentCode: '11',
        AccountType: 1,
        AllowPosting: true,
        ManualPostingPolicy: 1,
        CurrencyPolicy: 1,
        SpecificCurrencyCode: '',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(sample);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Accounts');
    XLSX.writeFile(workbook, 'chart-of-accounts-template.xlsx');
  }

  async onFileChanged(file: File | null): Promise<void> {
    this.file.set(file);
    this.parseError.set('');
    this.rows.set([]);
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        this.parseError.set(this.copy().importDialog.noRows);
        return;
      }
      const worksheet = workbook.Sheets[sheetName];
      if (!worksheet) {
        this.parseError.set(this.copy().importDialog.noRows);
        return;
      }
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });
      const parsed: ImportAccountRow[] = [];
      for (const raw of rawRows) {
        const code = cellText(raw, 'Code', 'code');
        const nameAr = cellText(raw, 'NameAr', 'nameAr');
        const nameEn = cellText(raw, 'NameEn', 'nameEn');
        if (!code || (!nameAr && !nameEn)) continue;
        const parentCode = cellText(raw, 'ParentCode', 'parentCode');
        const specificCurrencyCode = cellText(raw, 'SpecificCurrencyCode', 'specificCurrencyCode');
        parsed.push({
          code: code.toUpperCase(),
          nameAr: nameAr || nameEn,
          nameEn: nameEn || nameAr,
          parentCode: parentCode ? parentCode.toUpperCase() : null,
          accountType: parseEnum(raw['AccountType'] ?? raw['accountType'], 1, 6, 1) as AccountType,
          allowPosting: parseBool(raw['AllowPosting'] ?? raw['allowPosting']),
          manualPostingPolicy: parseEnum(
            raw['ManualPostingPolicy'] ?? raw['manualPostingPolicy'],
            1,
            3,
            1,
          ) as ManualPostingPolicy,
          currencyPolicy: parseEnum(
            raw['CurrencyPolicy'] ?? raw['currencyPolicy'],
            1,
            3,
            1,
          ) as AccountCurrencyPolicy,
          specificCurrencyCode: specificCurrencyCode ? specificCurrencyCode.toUpperCase() : null,
        });
      }
      if (parsed.length === 0) {
        this.parseError.set(this.copy().importDialog.noRows);
        return;
      }
      this.rows.set(parsed);
    } catch {
      this.parseError.set(this.copy().importDialog.parseFailed);
    }
  }

  importRows(): void {
    if (this.rows().length === 0) {
      this.parseError.set(this.copy().importDialog.noRows);
      return;
    }
    this.submitted.emit(this.rows());
  }

  close(): void {
    this.file.set(null);
    this.rows.set([]);
    this.parseError.set('');
    this.closed.emit();
  }
}

function cellText(row: Record<string, unknown>, first: string, second: string): string {
  const value = row[first] ?? row[second];
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function parseBool(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return ['true', '1', 'yes', 'y', 'نعم'].includes(normalized);
  }
  return false;
}

function parseEnum(value: unknown, min: number, max: number, fallback: number): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value.trim())
        : Number.NaN;
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}
