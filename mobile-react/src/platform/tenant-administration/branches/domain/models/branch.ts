export type BranchStatus = 'active' | 'archived' | 'all';
export type BranchSearchField = 'all' | 'nameAr' | 'nameEn' | 'code';
export type BranchSearchOperator =
  | 'contains'
  | 'doesNotContain'
  | 'equals'
  | 'doesNotEqual'
  | 'startsWith'
  | 'endsWith';
export type BranchSortColumn = 'nameEn' | 'nameAr' | 'code' | 'createdOn';

export interface Branch {
  id: number;
  code: string;
  nameEn: string;
  nameAr: string;
  isDeleted: boolean;
  createdOn: string;
  updatedOn?: string;
  timeZoneId?: string;
  openedOn?: string;
  closedOn?: string;
  email?: string;
  phone?: string;
  isHeadquarters: boolean;
  isOperationallyActive: boolean;
}

export interface BranchLookup {
  id: number;
  code: string;
  nameEn: string;
  nameAr: string;
}

export interface BranchRequest {
  code: string;
  nameEn: string;
  nameAr: string;
  timeZoneId?: string;
  openedOn?: string;
  email?: string;
  phone?: string;
  isHeadquarters?: boolean;
}

export interface BranchQuery {
  pageNumber: number;
  pageSize: number;
  search: string;
  searchField: BranchSearchField;
  searchOperator: BranchSearchOperator;
  status: BranchStatus;
  sortBy: BranchSortColumn;
  sortDirection: 'asc' | 'desc';
}

export interface BranchPageMetadata {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  pageNumber: number;
  totalCount: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface BranchPage {
  items: Branch[];
  metaData: BranchPageMetadata;
}

export interface BranchBulkResponse {
  createdCount: number;
}
