import { apiService } from '@/src/core/api';
import type {
  Account,
  AccountLookup,
  AccountPage,
  AccountPageQuery,
  AccountRequest,
  ApplyCoaTemplateRequest,
  ApplyCoaTemplateResponse,
  ProposedAccountCode,
} from '../../domain/models/coa-hierarchy';
import { coaHierarchyEndpoints } from './coa-hierarchy-endpoints';
import {
  accountLookupSchema,
  accountPageSchema,
  accountSchema,
  accountTreeSchema,
  applyCoaTemplateResponseSchema,
  proposedAccountCodeSchema,
  type AccountTreeTransport,
} from './coa-hierarchy-schemas';

export interface CoaHierarchyRemoteDataSource {
  getAccountPage(query: AccountPageQuery): Promise<AccountPage>;
  getAccountTree(): Promise<AccountTreeTransport[]>;
  getAccount(id: number): Promise<Account>;
  getAccountLookup(): Promise<AccountLookup[]>;
  getAccountCodeProposal(parentAccountId?: number | null): Promise<ProposedAccountCode>;
  applyCoaTemplate(request: ApplyCoaTemplateRequest): Promise<ApplyCoaTemplateResponse>;
  createAccount(request: AccountRequest): Promise<Account>;
  updateAccount(id: number, request: AccountRequest, rowVersion: string): Promise<Account>;
  archiveAccount(id: number, rowVersion: string): Promise<void>;
  restoreAccount(id: number, rowVersion: string): Promise<Account>;
}

export function toAccountPageQuery(query: AccountPageQuery): string {
  const params = new URLSearchParams({
    pageNumber: String(query.pageNumber),
    pageSize: String(query.pageSize),
    searchField: query.searchField,
    searchOperator: query.searchOperator,
    recordStatus: query.recordStatus,
    sortBy: query.sortBy,
    sortDirection: query.sortDirection,
  });
  if (query.search.trim()) params.set('search', query.search.trim());
  return params.toString();
}

export const coaHierarchyRemoteDataSource: CoaHierarchyRemoteDataSource = {
  async getAccountPage(query) { return accountPageSchema.parse(await apiService.get<unknown>(`${coaHierarchyEndpoints.accounts}?${toAccountPageQuery(query)}`)); },
  async getAccountTree() { return accountTreeSchema.parse(await apiService.get<unknown>(coaHierarchyEndpoints.accountTree)); },
  async getAccount(id) { return accountSchema.parse(await apiService.get<unknown>(coaHierarchyEndpoints.account(id))); },
  async getAccountLookup() { return accountLookupSchema.parse(await apiService.get<unknown>(coaHierarchyEndpoints.accountLookup)); },
  async getAccountCodeProposal(parentAccountId) {
    const query = parentAccountId && parentAccountId > 0 ? `?parentAccountId=${parentAccountId}` : '';
    return proposedAccountCodeSchema.parse(await apiService.get<unknown>(`${coaHierarchyEndpoints.accountCodeProposal}${query}`));
  },
  async applyCoaTemplate(request) { return applyCoaTemplateResponseSchema.parse(await apiService.post<unknown, ApplyCoaTemplateRequest>(coaHierarchyEndpoints.applyCoaTemplate, request)); },
  async createAccount(request) { return accountSchema.parse(await apiService.post<unknown, AccountRequest>(coaHierarchyEndpoints.accounts, request)); },
  async updateAccount(id, request, rowVersion) { return accountSchema.parse(await apiService.put<unknown, AccountRequest & { rowVersion: string }>(coaHierarchyEndpoints.account(id), { ...request, rowVersion })); },
  async archiveAccount(id, rowVersion) { await apiService.delete<unknown>(coaHierarchyEndpoints.account(id), { data: { rowVersion } }); },
  async restoreAccount(id, rowVersion) { return accountSchema.parse(await apiService.post<unknown, { rowVersion: string }>(coaHierarchyEndpoints.accountRestore(id), { rowVersion })); },
};
