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
