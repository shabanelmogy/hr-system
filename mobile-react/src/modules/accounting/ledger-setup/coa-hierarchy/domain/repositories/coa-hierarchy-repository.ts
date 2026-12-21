import type {
  Account,
  AccountLookup,
  AccountPage,
  AccountPageQuery,
  AccountRequest,
  AccountTreeNode,
  ApplyCoaTemplateRequest,
  ApplyCoaTemplateResponse,
  ProposedAccountCode,
} from '../models/coa-hierarchy';

export interface CoaHierarchyRepository {
  getAccountPage(query: AccountPageQuery): Promise<AccountPage>;
  getAccountTree(): Promise<AccountTreeNode[]>;
  getAccount(id: number): Promise<Account>;
  getAccountLookup(): Promise<AccountLookup[]>;
  getAccountCodeProposal(parentAccountId?: number | null): Promise<ProposedAccountCode>;
  applyCoaTemplate(request: ApplyCoaTemplateRequest): Promise<ApplyCoaTemplateResponse>;
  createAccount(request: AccountRequest): Promise<Account>;
  updateAccount(id: number, request: AccountRequest, rowVersion: string): Promise<Account>;
  archiveAccount(id: number, rowVersion: string): Promise<void>;
  restoreAccount(id: number, rowVersion: string): Promise<Account>;
}
