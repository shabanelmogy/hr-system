export type AccountRecordStatus = 'active' | 'archived' | 'all';
export type AccountSearchField = 'all' | 'code' | 'nameAr' | 'nameEn';
export type AccountSearchOperator = 'contains' | 'doesNotContain' | 'equals' | 'doesNotEqual' | 'startsWith' | 'endsWith';
export type AccountSortColumn = 'code' | 'nameAr' | 'nameEn' | 'createdOn';
export type SortDirection = 'asc' | 'desc';
export type AccountType = 1 | 2 | 3 | 4 | 5 | 6;
export type ManualPostingPolicy = 1 | 2 | 3;
export type AccountCurrencyPolicy = 1 | 2 | 3;
export type CoaOnboardingTemplate = 1 | 2 | 3;

export interface Account {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  accountType: AccountType;
  accountHierarchyLevelId: number | null;
  parentAccountId: number | null;
  allowPosting: boolean;
  manualPostingPolicy: ManualPostingPolicy;
  currencyPolicy: AccountCurrencyPolicy;
  specificCurrencyId: number | null;
  isDeleted: boolean;
  createdOn: string;
  updatedOn: string | null;
  rowVersion: string;
}

export interface AccountLookup {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  accountType: AccountType;
  allowPosting: boolean;
}

export interface AccountTreeNode {
  id: number;
  code: string;
  nameAr: string;
  nameEn: string;
  accountType: AccountType;
  allowPosting: boolean;
  parentAccountId: number | null;
}

export interface ProposedAccountCode { code: string }

export interface ApplyCoaTemplateRequest {
  template: CoaOnboardingTemplate;
  seedStarterJournals: boolean;
  seedDefaultMappings: boolean;
}

export interface ApplyCoaTemplateResponse {
  template: CoaOnboardingTemplate;
  accountsCreated: number;
  journalsCreated: number;
  mappingsCreated: number;
  settingsUpdated: boolean;
}

export interface AccountRequest {
  code: string;
  nameAr: string;
  nameEn: string;
  accountType: AccountType;
  accountHierarchyLevelId?: number | null;
  parentAccountId: number | null;
  allowPosting: boolean;
  manualPostingPolicy: ManualPostingPolicy;
  currencyPolicy: AccountCurrencyPolicy;
  specificCurrencyId: number | null;
}

export interface AccountPageQuery {
  pageNumber: number;
  pageSize: number;
  search: string;
  searchField: AccountSearchField;
  searchOperator: AccountSearchOperator;
  recordStatus: AccountRecordStatus;
  sortBy: AccountSortColumn;
  sortDirection: SortDirection;
}

export interface AccountPageMetadata {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  pageNumber: number;
  totalCount: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface AccountPage { items: Account[]; metaData: AccountPageMetadata }

export interface AccountHierarchyLevel {
  id: number;
  levelNumber: number;
  nameAr: string;
  nameEn: string;
  canPost: boolean;
  isDeleted: boolean;
  rowVersion: string;
}

export interface AccountHierarchyLevelRequest {
  levelNumber: number;
  nameAr: string;
  nameEn: string;
  canPost: boolean;
}
