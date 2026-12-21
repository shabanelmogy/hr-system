import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import * as XLSX from 'xlsx';
import type { Workbook, Worksheet } from 'exceljs';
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
  OptionSelect,
  type CollectionColumn,
} from '../../../../../shared/ui/public-api';
import { downloadBlob } from '../../../../../shared/data/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  AccountCurrencyPolicy,
  AccountType,
  CoaOnboardingTemplate,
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

interface ImportTemplateRow {
  readonly Code: string;
  readonly NameAr: string;
  readonly NameEn: string;
  readonly ParentCode: string;
  readonly AccountType: AccountType;
  readonly AllowPosting: boolean;
  readonly ManualPostingPolicy: ManualPostingPolicy;
  readonly CurrencyPolicy: AccountCurrencyPolicy;
  readonly SpecificCurrencyCode: string;
}

const templateHeaders = [
  'Code',
  'NameAr',
  'NameEn',
  'ParentCode',
  'AccountType',
  'AllowPosting',
  'ManualPostingPolicy',
  'CurrencyPolicy',
  'SpecificCurrencyCode',
] as const;

const excelAccountTypeOptions = [
  { code: 1, label: 'Asset / أصول' },
  { code: 2, label: 'Liability / التزامات' },
  { code: 3, label: 'Equity / حقوق ملكية' },
  { code: 4, label: 'Revenue / إيرادات' },
  { code: 5, label: 'Expense / مصروفات' },
  { code: 6, label: 'Off-balance / خارج الميزانية' },
] as const;
const excelBooleanOptions = ['Yes / نعم', 'No / لا'] as const;
const excelManualPostingOptions = [
  { code: 1, label: 'Allowed / مسموح' },
  { code: 2, label: 'Restricted / مقيّد' },
  { code: 3, label: 'Prohibited / محظور' },
] as const;
const excelCurrencyPolicyOptions = [
  { code: 1, label: 'Any currency / أي عملة' },
  { code: 2, label: 'Functional currency only / العملة الوظيفية فقط' },
  { code: 3, label: 'Specific currency / عملة محددة' },
] as const;

const commonTemplateRows: readonly ImportTemplateRow[] = [
  {
    Code: '3',
    NameAr: 'حقوق الملكية',
    NameEn: 'Equity',
    ParentCode: '',
    AccountType: 3,
    AllowPosting: false,
    ManualPostingPolicy: 1,
    CurrencyPolicy: 1,
    SpecificCurrencyCode: '',
  },
  {
    Code: '4',
    NameAr: 'الإيرادات',
    NameEn: 'Revenue',
    ParentCode: '',
    AccountType: 4,
    AllowPosting: false,
    ManualPostingPolicy: 1,
    CurrencyPolicy: 1,
    SpecificCurrencyCode: '',
  },
  {
    Code: '5',
    NameAr: 'المصروفات',
    NameEn: 'Expenses',
    ParentCode: '',
    AccountType: 5,
    AllowPosting: false,
    ManualPostingPolicy: 1,
    CurrencyPolicy: 1,
    SpecificCurrencyCode: '',
  },
];

const templateRows: Readonly<Record<CoaOnboardingTemplate, readonly ImportTemplateRow[]>> = {
  1: [],
  2: [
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
      Code: '110101',
      NameAr: 'الخزينة الرئيسية',
      NameEn: 'Main Cash',
      ParentCode: '11',
      AccountType: 1,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '1102',
      NameAr: 'العملاء',
      NameEn: 'Accounts Receivable',
      ParentCode: '11',
      AccountType: 1,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '2',
      NameAr: 'الالتزامات',
      NameEn: 'Liabilities',
      ParentCode: '',
      AccountType: 2,
      AllowPosting: false,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '2101',
      NameAr: 'الموردون',
      NameEn: 'Accounts Payable',
      ParentCode: '2',
      AccountType: 2,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    ...commonTemplateRows,
  ],
  3: [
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
      Code: '110101',
      NameAr: 'الصندوق الرئيسي',
      NameEn: 'Main Cash',
      ParentCode: '11',
      AccountType: 1,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '1102',
      NameAr: 'الذمم المدينة',
      NameEn: 'Accounts Receivable',
      ParentCode: '11',
      AccountType: 1,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '2',
      NameAr: 'الالتزامات',
      NameEn: 'Liabilities',
      ParentCode: '',
      AccountType: 2,
      AllowPosting: false,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    {
      Code: '2101',
      NameAr: 'الذمم الدائنة',
      NameEn: 'Accounts Payable',
      ParentCode: '2',
      AccountType: 2,
      AllowPosting: true,
      ManualPostingPolicy: 1,
      CurrencyPolicy: 1,
      SpecificCurrencyCode: '',
    },
    ...commonTemplateRows,
  ],
};

export function buildCoaImportTemplateRows(
  template: CoaOnboardingTemplate,
): readonly ImportTemplateRow[] {
  return templateRows[template];
}

export function combineImportRowIssues(
  localIssue: string,
  diagnostics: readonly ImportAccountDiagnostic[],
): string {
  return [localIssue, ...diagnostics.map((diagnostic) => diagnostic.message.trim()).filter(Boolean)]
    .filter(Boolean)
    .join(' | ');
}

function addNamedListValidation(worksheet: Worksheet, address: string, definedName: string): void {
  const validationSheet = worksheet as unknown as {
    dataValidations: {
      add: (
        range: string,
        validation: {
          type: 'list';
          allowBlank: boolean;
          formulae: string[];
          showErrorMessage: boolean;
          errorStyle: string;
          errorTitle: string;
          error: string;
        },
      ) => void;
    };
  };
  validationSheet.dataValidations.add(address, {
    type: 'list',
    allowBlank: false,
    formulae: [definedName],
    showErrorMessage: true,
    errorStyle: 'stop',
    errorTitle: 'Invalid value',
    error: 'Choose a value from the dropdown list.',
  });
}

function addHiddenValidationLists(workbook: Workbook): void {
  const lists = workbook.addWorksheet('_Lists');
  lists.state = 'hidden';
  lists.columns = [
    { header: 'AccountType', key: 'accountType', width: 32 },
    { header: 'AccountTypeCode', key: 'accountTypeCode', width: 16 },
    { header: 'AllowPosting', key: 'allowPosting', width: 22 },
    { header: 'AllowPostingCode', key: 'allowPostingCode', width: 16 },
    { header: 'ManualPostingPolicy', key: 'manualPostingPolicy', width: 28 },
    { header: 'ManualPostingPolicyCode', key: 'manualPostingPolicyCode', width: 24 },
    { header: 'CurrencyPolicy', key: 'currencyPolicy', width: 36 },
    { header: 'CurrencyPolicyCode', key: 'currencyPolicyCode', width: 20 },
  ];
  const maxRows = Math.max(
    excelAccountTypeOptions.length,
    excelBooleanOptions.length,
    excelManualPostingOptions.length,
    excelCurrencyPolicyOptions.length,
  );
  for (let index = 0; index < maxRows; index += 1) {
    lists.addRow([
      excelAccountTypeOptions[index]?.label ?? '',
      excelAccountTypeOptions[index]?.code ?? '',
      excelBooleanOptions[index] ?? '',
      index === 0 ? true : index === 1 ? false : '',
      excelManualPostingOptions[index]?.label ?? '',
      excelManualPostingOptions[index]?.code ?? '',
      excelCurrencyPolicyOptions[index]?.label ?? '',
      excelCurrencyPolicyOptions[index]?.code ?? '',
    ]);
  }
  workbook.definedNames.add('_Lists!$A$2:$A$7', 'CoaAccountTypes');
  workbook.definedNames.add('_Lists!$C$2:$C$3', 'CoaAllowPosting');
  workbook.definedNames.add('_Lists!$E$2:$E$4', 'CoaManualPostingPolicies');
  workbook.definedNames.add('_Lists!$G$2:$G$4', 'CoaCurrencyPolicies');
}

function toExcelTemplateRow(row: ImportTemplateRow): readonly unknown[] {
  return templateHeaders.map((header) => {
    switch (header) {
      case 'AccountType':
        return (
          excelAccountTypeOptions.find((option) => option.code === row.AccountType)?.label ?? ''
        );
      case 'AllowPosting':
        return row.AllowPosting ? excelBooleanOptions[0] : excelBooleanOptions[1];
      case 'ManualPostingPolicy':
        return (
          excelManualPostingOptions.find((option) => option.code === row.ManualPostingPolicy)
            ?.label ?? ''
        );
      case 'CurrencyPolicy':
        return (
          excelCurrencyPolicyOptions.find((option) => option.code === row.CurrencyPolicy)?.label ??
          ''
        );
      default:
        return row[header];
    }
  });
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
    OptionSelect,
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
  readonly template = signal('2');
  private readonly sheetRows = signal<readonly SheetAccount[]>([]);
  readonly rows = computed(() => this.sheetRows().map((entry) => entry.account));
  readonly parseError = signal('');
  readonly pageSizes = [5, 10, 25] as const;

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly templateOptions = computed(() => {
    const labels = this.copy().onboarding.templates;
    return ([2, 3, 1] as const).map((value) => ({
      value: String(value),
      label: labels[value],
    }));
  });
  readonly templateHint = computed(
    () => this.copy().onboarding.templateHints[Number(this.template()) as CoaOnboardingTemplate],
  );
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

  async downloadTemplate(): Promise<void> {
    const selectedTemplate = Number(this.template()) as CoaOnboardingTemplate;
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Accounts');
    worksheet.columns = templateHeaders.map((header) => ({
      header,
      key: header,
      width: header === 'NameAr' || header === 'NameEn' ? 28 : 20,
    }));
    worksheet.addRows(buildCoaImportTemplateRows(selectedTemplate).map(toExcelTemplateRow));
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    worksheet.autoFilter = 'A1:I1001';
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F4E78' },
    };
    const instructions = workbook.addWorksheet('Instructions');
    instructions.columns = [
      { header: 'Field', key: 'field', width: 24 },
      { header: 'الحقل', key: 'arabicField', width: 24 },
      { header: 'Required / مطلوب', key: 'required', width: 18 },
      { header: 'Allowed values / example', key: 'values', width: 80 },
    ];
    instructions.addRows([
      ['Code', 'الكود', 'Yes / نعم', 'Unique account code, for example 110101'],
      ['NameAr', 'الاسم العربي', 'Yes / نعم', 'Arabic account name / اسم الحساب بالعربية'],
      ['NameEn', 'الاسم الإنجليزي', 'Yes / نعم', 'English account name / اسم الحساب بالإنجليزية'],
      [
        'ParentCode',
        'كود الأب',
        'No / اختياري',
        'Existing parent Code, or blank for a root account / كود الأب أو فارغ للحساب الرئيسي',
      ],
      [
        'AccountType',
        'نوع الحساب',
        'Yes / نعم',
        'Asset / أصول | Liability / التزامات | Equity / حقوق ملكية | Revenue / إيرادات | Expense / مصروفات | Off-balance / خارج الميزانية',
      ],
      ['AllowPosting', 'السماح بالترحيل', 'Yes / نعم', 'Yes / نعم or No / لا'],
      [
        'ManualPostingPolicy',
        'سياسة الترحيل اليدوي',
        'Yes / نعم',
        'Allowed / مسموح | Restricted / مقيّد | Prohibited / محظور',
      ],
      [
        'CurrencyPolicy',
        'سياسة العملة',
        'Yes / نعم',
        'Any currency / أي عملة | Functional currency only / العملة الوظيفية فقط | Specific currency / عملة محددة',
      ],
      [
        'SpecificCurrencyCode',
        'كود العملة',
        'No / اختياري',
        'ISO code such as EGP or SAR when CurrencyPolicy is 3',
      ],
    ]);
    instructions.views = [{ state: 'frozen', ySplit: 1 }];
    instructions.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    instructions.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F4E78' },
    };
    addHiddenValidationLists(workbook);
    addNamedListValidation(worksheet, 'E2:E1001', 'CoaAccountTypes');
    addNamedListValidation(worksheet, 'F2:F1001', 'CoaAllowPosting');
    addNamedListValidation(worksheet, 'G2:G1001', 'CoaManualPostingPolicies');
    addNamedListValidation(worksheet, 'H2:H1001', 'CoaCurrencyPolicies');
    const fileName = ({ 1: 'blank', 2: 'egypt', 3: 'saudi' } as const)[selectedTemplate];
    const buffer = await workbook.xlsx.writeBuffer();
    downloadBlob(
      new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      `chart-of-accounts-${fileName}-template.xlsx`,
    );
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
          accountType: parseEnum(
            raw['AccountType'] ?? raw['accountType'],
            1,
            6,
            1,
            excelAccountTypeOptions,
          ) as AccountType,
          allowPosting: parseBool(raw['AllowPosting'] ?? raw['allowPosting']),
          manualPostingPolicy: parseEnum(
            raw['ManualPostingPolicy'] ?? raw['manualPostingPolicy'],
            1,
            3,
            1,
            excelManualPostingOptions,
          ) as ManualPostingPolicy,
          currencyPolicy: parseEnum(
            raw['CurrencyPolicy'] ?? raw['currencyPolicy'],
            1,
            3,
            1,
            excelCurrencyPolicyOptions,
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
    return (
      ['true', '1', 'yes', 'y', 'نعم'].includes(normalized) ||
      normalized.startsWith('true ') ||
      normalized.startsWith('yes ') ||
      normalized.startsWith('نعم ')
    );
  }
  return false;
}

function parseEnum(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
  options: readonly { readonly code: number; readonly label: string }[] = [],
): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(
            /^\s*(\d+)/.exec(value)?.[1] ??
              options.find((option) => option.label.toLowerCase() === value.trim().toLowerCase())
                ?.code ??
              value.trim(),
          )
        : Number.NaN;
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}
