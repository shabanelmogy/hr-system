export type CostCenterStatus = 'active' | 'archived' | 'all';
export type CostCenterSearchField = 'all' | 'nameAr' | 'nameEn' | 'code' | 'parent';
export type CostCenterSearchOperator =
  | 'contains'
  | 'doesNotContain'
  | 'equals'
  | 'doesNotEqual'
  | 'startsWith'
  | 'endsWith';
export type CostCenterSortColumn = 'nameEn' | 'nameAr' | 'code' | 'parent' | 'createdOn';

export interface CostCenter {
  id: number;
  code: string;
  nameEn: string;
  nameAr: string;
  isDeleted: boolean;
  createdOn: string;
  updatedOn?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  parentCostCenterId?: number;
  parentNameEn?: string;
  parentNameAr?: string;
  managerId?: number;
}

export interface CostCenterLookup {
  id: number;
  code: string;
  nameEn: string;
  nameAr: string;
}

export interface CostCenterRequest {
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn?: string;
  descriptionAr?: string;
  parentCostCenterId?: number;
  managerId?: number;
}

export interface CostCenterQuery {
  pageNumber: number;
  pageSize: number;
  search: string;
  searchField: CostCenterSearchField;
  searchOperator: CostCenterSearchOperator;
  status: CostCenterStatus;
  sortBy: CostCenterSortColumn;
  sortDirection: 'asc' | 'desc';
  parentId?: number;
}

export interface CostCenterPageMetadata {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  pageNumber: number;
  totalCount: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface CostCenterPage {
  items: CostCenter[];
  metaData: CostCenterPageMetadata;
}

export interface CostCenterBulkResponse {
  createdCount: number;
}
