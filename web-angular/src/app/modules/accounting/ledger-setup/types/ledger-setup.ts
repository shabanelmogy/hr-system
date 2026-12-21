export type FiscalPeriodFrequency = 1 | 2;
export type FiscalYearStatus = 1 | 2 | 3 | 4 | 5;
export type FiscalYearLifecycleAction =
  'open' | 'begin-closing' | 'close' | 'lock' | 'reopen' | 'set-current';

export interface LedgerPageMeta {
  readonly currentPage: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

export interface LedgerPage<T> {
  readonly items: readonly T[];
  readonly metaData: LedgerPageMeta;
}

export interface FiscalPeriod {
  readonly id: number;
  readonly sequence: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: number;
}

export interface FiscalYearListItem {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly periodFrequency: FiscalPeriodFrequency;
  readonly status: FiscalYearStatus;
  readonly isCurrent: boolean;
  readonly periodsCount: number;
  readonly isDeleted: boolean;
  readonly rowVersion: string;
}

export interface FiscalYearDetail extends Omit<FiscalYearListItem, 'periodsCount'> {
  readonly periods: readonly FiscalPeriod[];
}

export interface FiscalYearMutation {
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly periodFrequency: FiscalPeriodFrequency;
}

export interface CostCenter {
  readonly id: number;
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly isDeleted: boolean;
  readonly descriptionEn: string | null;
  readonly descriptionAr: string | null;
  readonly parentCostCenterId: number | null;
  readonly parentNameEn: string | null;
  readonly parentNameAr: string | null;
  readonly managerId: number | null;
}

export interface CostCenterLookup {
  readonly id: number;
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
}

export interface CostCenterMutation {
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly descriptionEn: string | null;
  readonly descriptionAr: string | null;
  readonly parentCostCenterId: number | null;
}

export interface Currency {
  readonly id: number;
  readonly currencyCode: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly symbol: string;
  readonly isDeleted: boolean;
  readonly rowVersion: string;
}

export interface CurrencyMutation {
  readonly currencyCode: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly symbol: string;
}

export type AccountNatureCode =
  'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE' | 'OFF_BALANCE';

export interface AccountTypeDefinition {
  readonly id: number;
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly natureCode: AccountNatureCode;
  readonly isSystem: boolean;
  readonly isDeleted: boolean;
  readonly rowVersion: string;
}

export interface AccountTypeDefinitionMutation {
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
  readonly natureCode: AccountNatureCode;
}

export type AccountType = 1 | 2 | 3 | 4 | 5 | 6;
export type ManualPostingPolicy = 1 | 2 | 3;
export type AccountCurrencyPolicy = 1 | 2 | 3;
export type CoaOnboardingTemplate = 1 | 2 | 3;

export interface BookItem {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly isPrimary: boolean;
  readonly isDeleted: boolean;
  readonly rowVersion: string;
}

export interface AccountingCompanySettings {
  readonly id: number;
  readonly functionalCurrencyId: number;
  readonly primaryBookId: number;
  readonly fxGainAccountId: number | null;
  readonly fxLossAccountId: number | null;
  readonly unrealizedFxGainAccountId: number | null;
  readonly unrealizedFxLossAccountId: number | null;
  readonly retainedEarningsAccountId: number | null;
  readonly roundingAccountId: number | null;
  readonly strictImmutableMode: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
}

export interface AccountingCompanySettingsMutation {
  readonly functionalCurrencyId: number;
  readonly primaryBookId: number;
  readonly rowVersion: string | null;
  readonly fxGainAccountId: number | null;
  readonly fxLossAccountId: number | null;
  readonly unrealizedFxGainAccountId: number | null;
  readonly unrealizedFxLossAccountId: number | null;
  readonly retainedEarningsAccountId: number | null;
  readonly roundingAccountId: number | null;
  readonly strictImmutableMode: boolean;
}

export interface AccountItem {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly accountType: AccountType;
  readonly parentAccountId: number | null;
  readonly allowPosting: boolean;
  readonly manualPostingPolicy: ManualPostingPolicy;
  readonly currencyPolicy: AccountCurrencyPolicy;
  readonly specificCurrencyId: number | null;
  readonly isDeleted: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
}

export interface AccountLookup {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly accountType: AccountType;
  readonly allowPosting: boolean;
}

export interface AccountTreeNode {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly accountType: AccountType;
  readonly allowPosting: boolean;
  readonly children: readonly AccountTreeNode[];
}

export interface AccountMutation {
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly accountType: AccountType;
  readonly parentAccountId: number | null;
  readonly allowPosting: boolean;
  readonly manualPostingPolicy: ManualPostingPolicy;
  readonly currencyPolicy: AccountCurrencyPolicy;
  readonly specificCurrencyId: number | null;
  readonly rowVersion: string | null;
}

export interface ApplyCoaTemplateRequest {
  readonly template: CoaOnboardingTemplate;
  readonly seedStarterJournals: boolean;
  readonly seedDefaultMappings: boolean;
}

export interface ApplyCoaTemplateResponse {
  readonly template: CoaOnboardingTemplate;
  readonly accountsCreated: number;
  readonly journalsCreated: number;
  readonly mappingsCreated: number;
  readonly settingsUpdated: boolean;
}

export interface ImportAccountRow {
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly parentCode: string | null;
  readonly accountType: AccountType;
  readonly allowPosting: boolean;
  readonly manualPostingPolicy: ManualPostingPolicy;
  readonly currencyPolicy: AccountCurrencyPolicy;
  readonly specificCurrencyCode: string | null;
}

export interface ImportAccountsResponse {
  readonly importedCount: number;
  readonly accounts: readonly AccountItem[];
  readonly diagnostics: readonly ImportAccountDiagnostic[];
}

export interface ImportAccountDiagnostic {
  readonly rowNumber: number;
  readonly code: string | null;
  readonly field: string | null;
  readonly message: string;
}

export const standardAccountPurposes = [
  'CASH',
  'BANK',
  'AR',
  'AP',
  'VAT_INPUT',
  'VAT_OUTPUT',
  'SALES_REVENUE',
  'COGS',
  'FX_GAIN',
  'FX_LOSS',
  'ROUNDING',
  'RETAINED_EARNINGS',
] as const;

export type StandardAccountPurpose = (typeof standardAccountPurposes)[number];
export type AccountMappingSourceType = 1;
export type PostingProfileContextType = 1;
export type AccountResolutionStatus = 1 | 2 | 3;

export interface AccountMappingItem {
  readonly id: number;
  readonly bookId: number;
  readonly purposeCode: string;
  readonly sourceType: AccountMappingSourceType;
  readonly sourceReferenceId: string | null;
  readonly accountId: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
  readonly rowVersion: string;
}

export interface AccountMappingMutation {
  readonly bookId: number;
  readonly purposeCode: string;
  readonly sourceType: AccountMappingSourceType;
  readonly sourceReferenceId: null;
  readonly accountId: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
  readonly rowVersion?: string;
}

export interface PostingProfileItem {
  readonly id: number;
  readonly bookId: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly purposeCode: string;
  readonly contextType: PostingProfileContextType;
  readonly contextReferenceId: string | null;
  readonly accountId: number;
  readonly priority: number;
  readonly version: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
  readonly rowVersion: string;
}

export interface PostingProfileMutation {
  readonly bookId: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly purposeCode: string;
  readonly contextType: PostingProfileContextType;
  readonly contextReferenceId: null;
  readonly accountId: number;
  readonly priority: number;
  readonly version: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
  readonly rowVersion?: string;
}

export interface ResolveAccountPreviewRequest {
  readonly bookId: number;
  readonly purposeCode: string;
  readonly onDate: string;
  readonly contextReferenceId: null;
}

export interface AccountResolutionCandidate {
  readonly ruleId: number;
  readonly ruleType: string;
  readonly accountId: number;
  readonly specificity: number;
  readonly priority: number;
}

export interface ResolveAccountPreviewResult {
  readonly status: AccountResolutionStatus;
  readonly accountId: number | null;
  readonly candidates: readonly AccountResolutionCandidate[];
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Invalid ledger payload');
  return v as Rec;
};
const str = (v: unknown, fb = ''): string => (typeof v === 'string' ? v : fb);
const optStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const num = (v: unknown, fb = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const optNum = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;
const bool = (v: unknown): boolean => v === true;

function parsePage<T>(body: unknown, itemFn: (raw: unknown) => T): LedgerPage<T> {
  const o = rec(body);
  const items = Array.isArray(o['items']) ? o['items'] : [];
  const meta = rec(o['metaData'] ?? o['metadata'] ?? {});
  return {
    items: items.map(itemFn),
    metaData: {
      currentPage: num(meta['currentPage'] ?? meta['pageNumber'], 1),
      pageSize: num(meta['pageSize'], 10),
      totalCount: num(meta['totalCount'], items.length),
      totalPages: num(meta['totalPages'], 1),
    },
  };
}

export const parseFiscalYearItem = (raw: unknown): FiscalYearListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameAr: str(o['nameAr']),
    nameEn: str(o['nameEn']),
    startDate: str(o['startDate']),
    endDate: str(o['endDate']),
    periodFrequency: num(o['periodFrequency'], 1) as FiscalPeriodFrequency,
    status: num(o['status'], 1) as FiscalYearStatus,
    isCurrent: bool(o['isCurrent']),
    periodsCount: num(o['periodsCount']),
    isDeleted: bool(o['isDeleted']),
    rowVersion: str(o['rowVersion']),
  };
};
export const parseFiscalYearPage = (body: unknown) => parsePage(body, parseFiscalYearItem);

export const parseFiscalYearDetail = (raw: unknown): FiscalYearDetail => {
  const o = rec(raw);
  const periodsRaw = Array.isArray(o['periods']) ? o['periods'] : [];
  const { periodsCount: _ignored, ...rest } = parseFiscalYearItem(raw);
  return {
    ...rest,
    periods: periodsRaw.map((pRaw) => {
      const p = rec(pRaw);
      return {
        id: num(p['id']),
        sequence: num(p['sequence']),
        code: str(p['code']),
        nameAr: str(p['nameAr']),
        nameEn: str(p['nameEn']),
        startDate: str(p['startDate']),
        endDate: str(p['endDate']),
        status: num(p['status'], 1),
      };
    }),
  };
};

export const parseCostCenter = (raw: unknown): CostCenter => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameEn: str(o['nameEn']),
    nameAr: str(o['nameAr']),
    isDeleted: bool(o['isDeleted']),
    descriptionEn: optStr(o['descriptionEn']),
    descriptionAr: optStr(o['descriptionAr']),
    parentCostCenterId: optNum(o['parentCostCenterId']),
    parentNameEn: optStr(o['parentNameEn']),
    parentNameAr: optStr(o['parentNameAr']),
    managerId: optNum(o['managerId']),
  };
};
export const parseCostCenterPage = (body: unknown) => parsePage(body, parseCostCenter);
export const parseCostCenterLookups = (body: unknown): readonly CostCenterLookup[] =>
  (Array.isArray(body) ? body : []).map((raw) => {
    const o = rec(raw);
    return {
      id: num(o['id']),
      code: str(o['code']),
      nameEn: str(o['nameEn']),
      nameAr: str(o['nameAr']),
    };
  });

export const parseCurrency = (raw: unknown): Currency => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    currencyCode: str(o['currencyCode']),
    nameEn: str(o['nameEn']),
    nameAr: str(o['nameAr']),
    symbol: str(o['symbol']),
    isDeleted: bool(o['isDeleted']),
    rowVersion: str(o['rowVersion']),
  };
};
export const parseCurrencyPage = (body: unknown) => parsePage(body, parseCurrency);

const accountNatureCodes: readonly AccountNatureCode[] = [
  'ASSET',
  'LIABILITY',
  'EQUITY',
  'REVENUE',
  'EXPENSE',
  'OFF_BALANCE',
];

const parseAccountNatureCode = (value: unknown): AccountNatureCode => {
  const normalized = str(value).toUpperCase();
  return accountNatureCodes.includes(normalized as AccountNatureCode)
    ? (normalized as AccountNatureCode)
    : 'ASSET';
};

export const parseAccountTypeDefinition = (raw: unknown): AccountTypeDefinition => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameEn: str(o['nameEn']),
    nameAr: str(o['nameAr']),
    natureCode: parseAccountNatureCode(o['natureCode']),
    isSystem: bool(o['isSystem']),
    isDeleted: bool(o['isDeleted']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseAccountTypeDefinitionPage = (body: unknown) =>
  parsePage(body, parseAccountTypeDefinition);

export const fiscalYearStatusKey = (status: FiscalYearStatus): string => {
  switch (status) {
    case 1:
      return 'draft';
    case 2:
      return 'open';
    case 3:
      return 'closing';
    case 4:
      return 'closed';
    case 5:
      return 'locked';
  }
};

export const parseBook = (raw: unknown): BookItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameAr: str(o['nameAr']),
    nameEn: str(o['nameEn']),
    isPrimary: bool(o['isPrimary']),
    isDeleted: bool(o['isDeleted']),
    rowVersion: str(o['rowVersion']),
  };
};
export const parseBooks = (body: unknown): readonly BookItem[] =>
  (Array.isArray(body) ? body : []).map(parseBook);

export const parseAccountingSettings = (raw: unknown): AccountingCompanySettings => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    functionalCurrencyId: num(o['functionalCurrencyId']),
    primaryBookId: num(o['primaryBookId']),
    fxGainAccountId: optNum(o['fxGainAccountId']),
    fxLossAccountId: optNum(o['fxLossAccountId']),
    unrealizedFxGainAccountId: optNum(o['unrealizedFxGainAccountId']),
    unrealizedFxLossAccountId: optNum(o['unrealizedFxLossAccountId']),
    retainedEarningsAccountId: optNum(o['retainedEarningsAccountId']),
    roundingAccountId: optNum(o['roundingAccountId']),
    strictImmutableMode: bool(o['strictImmutableMode']),
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseAccountItem = (raw: unknown): AccountItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameAr: str(o['nameAr']),
    nameEn: str(o['nameEn']),
    accountType: num(o['accountType'], 1) as AccountType,
    parentAccountId: optNum(o['parentAccountId']),
    allowPosting: bool(o['allowPosting']),
    manualPostingPolicy: num(o['manualPostingPolicy'], 1) as ManualPostingPolicy,
    currencyPolicy: num(o['currencyPolicy'], 1) as AccountCurrencyPolicy,
    specificCurrencyId: optNum(o['specificCurrencyId']),
    isDeleted: bool(o['isDeleted']),
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
  };
};
export const parseAccountPage = (body: unknown) => parsePage(body, parseAccountItem);

export const parseAccountLookups = (body: unknown): readonly AccountLookup[] =>
  (Array.isArray(body) ? body : []).map((raw) => {
    const o = rec(raw);
    return {
      id: num(o['id']),
      code: str(o['code']),
      nameAr: str(o['nameAr']),
      nameEn: str(o['nameEn']),
      accountType: num(o['accountType'], 1) as AccountType,
      allowPosting: bool(o['allowPosting']),
    };
  });

export const parseAccountTreeNode = (raw: unknown): AccountTreeNode => {
  const o = rec(raw);
  const children = Array.isArray(o['children']) ? o['children'] : [];
  return {
    id: num(o['id']),
    code: str(o['code']),
    nameAr: str(o['nameAr']),
    nameEn: str(o['nameEn']),
    accountType: num(o['accountType'], 1) as AccountType,
    allowPosting: bool(o['allowPosting']),
    children: children.map(parseAccountTreeNode),
  };
};
export const parseAccountTree = (body: unknown): readonly AccountTreeNode[] =>
  (Array.isArray(body) ? body : []).map(parseAccountTreeNode);

export const parseAccountCodeProposal = (raw: unknown): string => str(rec(raw)['code']);

export const parseApplyCoaTemplateResponse = (raw: unknown): ApplyCoaTemplateResponse => {
  const o = rec(raw);
  return {
    template: num(o['template'], 1) as CoaOnboardingTemplate,
    accountsCreated: num(o['accountsCreated']),
    journalsCreated: num(o['journalsCreated']),
    mappingsCreated: num(o['mappingsCreated']),
    settingsUpdated: bool(o['settingsUpdated']),
  };
};

export const parseImportAccountsResponse = (raw: unknown): ImportAccountsResponse => {
  const o = rec(raw);
  const accounts = Array.isArray(o['accounts']) ? o['accounts'].map(parseAccountItem) : [];
  const diagnostics = Array.isArray(o['diagnostics'])
    ? o['diagnostics'].flatMap((entry): ImportAccountDiagnostic[] => {
        const item = rec(entry);
        const rowNumber = num(item['rowNumber']);
        const message = str(item['message']);
        return rowNumber > 0 && message
          ? [
              {
                rowNumber,
                code: optStr(item['code']),
                field: optStr(item['field']),
                message,
              },
            ]
          : [];
      })
    : [];
  return {
    importedCount: num(o['importedCount'], accounts.length),
    accounts,
    diagnostics,
  };
};

export const parseAccountMapping = (raw: unknown): AccountMappingItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    bookId: num(o['bookId']),
    purposeCode: str(o['purposeCode']),
    sourceType: 1,
    sourceReferenceId: optStr(o['sourceReferenceId']),
    accountId: num(o['accountId']),
    effectiveFrom: str(o['effectiveFrom']),
    effectiveTo: optStr(o['effectiveTo']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseAccountMappings = (body: unknown): readonly AccountMappingItem[] =>
  (Array.isArray(body) ? body : []).map(parseAccountMapping);

export const parsePostingProfile = (raw: unknown): PostingProfileItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    bookId: num(o['bookId']),
    code: str(o['code']),
    nameAr: str(o['nameAr']),
    nameEn: str(o['nameEn']),
    purposeCode: str(o['purposeCode']),
    contextType: 1,
    contextReferenceId: optStr(o['contextReferenceId']),
    accountId: num(o['accountId']),
    priority: num(o['priority']),
    version: num(o['version'], 1),
    effectiveFrom: str(o['effectiveFrom']),
    effectiveTo: optStr(o['effectiveTo']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parsePostingProfiles = (body: unknown): readonly PostingProfileItem[] =>
  (Array.isArray(body) ? body : []).map(parsePostingProfile);

export const parseResolveAccountPreview = (raw: unknown): ResolveAccountPreviewResult => {
  const o = rec(raw);
  const statusRaw = num(o['status'], 2);
  const status: AccountResolutionStatus = statusRaw === 1 || statusRaw === 3 ? statusRaw : 2;
  const candidatesRaw = Array.isArray(o['candidates']) ? o['candidates'] : [];
  return {
    status,
    accountId: optNum(o['accountId']),
    candidates: candidatesRaw.map((candidate) => {
      const c = rec(candidate);
      return {
        ruleId: num(c['ruleId']),
        ruleType: str(c['ruleType']),
        accountId: num(c['accountId']),
        specificity: num(c['specificity']),
        priority: num(c['priority']),
      };
    }),
  };
};
