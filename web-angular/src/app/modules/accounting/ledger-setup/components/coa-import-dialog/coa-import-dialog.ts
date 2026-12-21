import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import * as XLSX from 'xlsx';
import {
  ActionButton,
  CollectionCell,
  CollectionColumnPipe,
  createLocalCollection,
  DialogPanel,
  FeedbackState,
  SpreadsheetImportPanel,
  StatusBadge,
  MyDataGrid,
  type CollectionColumn,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountCurrencyPolicy,
  AccountType,
  ImportAccountDiagnostic,
  ImportAccountRow,
  ManualPostingPolicy,
} from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

interface SheetAccount {
  readonly rowNumber: number;
  readonly account: ImportAccountRow;
}

interface AccountPreviewRow extends ImportAccountRow {
  readonly rowNumber: number;
  readonly issue: string;
}

export function combineImportRowIssues(
  localIssue: string,
  diagnostics: readonly ImportAccountDiagnostic[],
): string {
  return [localIssue, ...diagnostics.map((diagnostic) => diagnostic.message.trim()).filter(Boolean)]
    .filter(Boolean)
    .join(' | ');
}

@Component({
  selector: 'erp-coa-import-dialog',
  imports: [
    ActionButton,
    CollectionCell,
    CollectionColumnPipe,
    DialogPanel,
    FeedbackState,
    MyDataGrid,
    NgTemplateOutlet,
    SpreadsheetImportPanel,
    StatusBadge,
    UiTextPipe,
  ],
  templateUrl: './coa-import-dialog.html',
})
export class CoaImportDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly pending = input(false);
  readonly error = input('');
  readonly diagnostics = input<readonly ImportAccountDiagnostic[]>([]);
  readonly submitted = output<readonly ImportAccountRow[]>();
  readonly closed = output<void>();

  readonly panel = viewChild(SpreadsheetImportPanel);
  readonly headers =
    'Code, NameAr, NameEn, ParentCode, AccountType, AllowPosting, ManualPostingPolicy, CurrencyPolicy, SpecificCurrencyCode';
  readonly reading = signal(false);
  readonly fileChanged = output<void>();
  readonly file = signal<File | null>(null);
  private readonly sheetRows = signal<readonly SheetAccount[]>([]);
  readonly rows = computed(() => this.sheetRows().map((entry) => entry.account));
  readonly parseError = signal('');
  readonly pageSizes = [5, 10, 25] as const;

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly previewRows = computed<readonly AccountPreviewRow[]>(() => {
    const codes = new Set<string>();
    const duplicates = new Set<string>();
    for (const row of this.rows()) {
      if (codes.has(row.code)) duplicates.add(row.code);
      codes.add(row.code);
    }
    const labels = this.copy().importDialog;
    const serverIssues = new Map<number, readonly ImportAccountDiagnostic[]>();
    for (const diagnostic of this.diagnostics()) {
      const rowIssues = serverIssues.get(diagnostic.rowNumber) ?? [];
      serverIssues.set(diagnostic.rowNumber, [...rowIssues, diagnostic]);
    }
    return this.sheetRows().map(({ account: row, rowNumber }) => {
      const missing = [
        !row.code && labels.columns.code,
        !row.nameAr && labels.columns.nameAr,
        !row.nameEn && labels.columns.nameEn,
      ].filter(Boolean);
      const localIssue = missing.length
        ? missing.join(', ') + ' — ' + this.locale.translate('validation.required')
        : duplicates.has(row.code)
          ? labels.duplicateCode
          : '';
      return {
        ...row,
        rowNumber,
        issue: combineImportRowIssues(localIssue, serverIssues.get(rowNumber) ?? []),
      };
    });
  });
  readonly counts = computed(() => {
    const invalid = this.previewRows().filter((row) => row.issue).length;
    return { invalid, pending: this.rows().length - invalid };
  });
  readonly message = computed(
    () =>
      this.parseError() ||
      this.error() ||
      (this.counts().invalid
        ? this.locale.translate('imports.rowsNeedAttention', 'core', {
            count: this.counts().invalid,
          })
        : ''),
  );
  readonly canImport = computed(
    () =>
      !this.pending() &&
      !this.reading() &&
      this.rows().length > 0 &&
      !this.counts().invalid &&
      !this.parseError(),
  );
  readonly rowId = (row: AccountPreviewRow) => row.rowNumber;
  readonly rowLabel = (row: AccountPreviewRow) =>
    [row.code, this.locale.language() === 'ar' ? row.nameAr : row.nameEn, row.issue]
      .filter(Boolean)
      .join(' — ');

  readonly previewCollection = createLocalCollection<AccountPreviewRow>({
    rows: () => this.previewRows(),
    scopeKey: () => this.file()?.name ?? 'empty',
    pageSizes: this.pageSizes,
    sortValues: {
      rowNumber: (row) => row.rowNumber,
      code: (row) => row.code,
      nameEn: (row) => row.nameEn,
      nameAr: (row) => row.nameAr,
      parentCode: (row) => row.parentCode ?? '',
      accountType: (row) => row.accountType,
    },
  });

  readonly previewColumns = computed<readonly CollectionColumn<AccountPreviewRow>[]>(() => [
    {
      key: 'rowNumber',
      header: this.locale.translate('imports.row'),
      width: 72,
      sortField: 'rowNumber',
      value: (row) => row.rowNumber,
    },
    {
      key: 'status',
      header: this.locale.translate('imports.status'),
      width: 115,
      value: (row) => this.locale.translate(row.issue ? 'imports.invalid' : 'imports.pending'),
    },
    ...(this.counts().invalid
      ? [
          {
            key: 'issue',
            header: this.locale.translate('imports.errorDetails'),
            minWidth: 240,
            value: (row: AccountPreviewRow) => row.issue,
          },
        ]
      : []),
    {
      key: 'code',
      sortField: 'code',
      minWidth: 112,
      header: this.copy().importDialog.columns.code,
      value: (row) => row.code,
    },
    {
      key: 'nameEn',
      sortField: 'nameEn',
      minWidth: 150,
      header: this.copy().importDialog.columns.nameEn,
      value: (row) => row.nameEn,
    },
    {
      key: 'nameAr',
      sortField: 'nameAr',
      minWidth: 150,
      header: this.copy().importDialog.columns.nameAr,
      value: (row) => row.nameAr,
    },
    {
      key: 'parentCode',
      sortField: 'parentCode',
      minWidth: 128,
      header: this.copy().importDialog.columns.parentCode,
      value: (row) => row.parentCode ?? '—',
    },
    {
      key: 'accountType',
      sortField: 'accountType',
      minWidth: 124,
      header: this.copy().importDialog.columns.accountType,
      value: (row) => this.copy().accountTypes[row.accountType],
    },
    {
      key: 'allowPosting',
      header: this.copy().importDialog.columns.allowPosting,
      width: 106,
      value: (row) =>
        this.locale.translate(
          row.allowPosting ? 'ledgerSetup.boolean.yes' : 'ledgerSetup.boolean.no',
          'accounting',
        ),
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
    if (this.pending()) return;
    this.fileChanged.emit();
    this.file.set(file);
    this.reading.set(!!file);
    this.parseError.set('');
    this.sheetRows.set([]);
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      if (this.file() !== file) return;
      const workbook = file.name.toLowerCase().endsWith('.csv')
        ? XLSX.read(decodeCsv(buffer), { type: 'string', raw: true })
        : XLSX.read(buffer, { type: 'array' });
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
      const parsed: SheetAccount[] = [];
      for (const [index, raw] of rawRows.entries()) {
        const code = cellText(raw, 'Code', 'code');
        const nameAr = cellText(raw, 'NameAr', 'nameAr');
        const nameEn = cellText(raw, 'NameEn', 'nameEn');
        if (
          !code &&
          !nameAr &&
          !nameEn &&
          Object.values(raw).every((value) => !String(value).trim())
        )
          continue;
        const parentCode = cellText(raw, 'ParentCode', 'parentCode');
        const specificCurrencyCode = cellText(raw, 'SpecificCurrencyCode', 'specificCurrencyCode');
        const sheetIndex = raw['__rowNum__'];
        const rowNumber = typeof sheetIndex === 'number' ? sheetIndex + 1 : index + 2;
        const account: ImportAccountRow = {
          code: code.toUpperCase(),
          nameAr,
          nameEn,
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
        };
        parsed.push({ rowNumber, account });
      }
      if (parsed.length === 0) {
        this.parseError.set(this.copy().importDialog.noRows);
        return;
      }
      if (parsed.length > 1000) {
        this.parseError.set(
          this.locale.translate('imports.errors.rowLimitExceeded', 'core', { maxRows: 1000 }),
        );
        return;
      }
      this.sheetRows.set(parsed);
    } catch {
      if (this.file() === file) this.parseError.set(this.copy().importDialog.parseFailed);
    } finally {
      if (this.file() === file) this.reading.set(false);
    }
  }

  importRows(): void {
    if (!this.canImport()) return;
    this.submitted.emit(this.rows());
  }

  close(): void {
    this.reading.set(false);
    this.file.set(null);
    this.sheetRows.set([]);
    this.parseError.set('');
    this.closed.emit();
  }
}

function decodeCsv(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const encoding =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? 'utf-16le'
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? 'utf-16be'
        : 'utf-8';
  return new TextDecoder(encoding, { fatal: true }).decode(buffer);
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
