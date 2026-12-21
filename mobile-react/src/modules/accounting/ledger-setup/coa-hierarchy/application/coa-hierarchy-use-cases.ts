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
} from '../domain/models/coa-hierarchy';
import { normalizeAccountRequest } from '../domain/policies/coa-hierarchy-request-policy';
import type { CoaHierarchyRepository } from '../domain/repositories/coa-hierarchy-repository';

export interface SaveAccountInput { id: number | null; request: AccountRequest; rowVersion?: string }
export interface CoaHierarchyUseCases {
  getAccountPage(query: AccountPageQuery): Promise<AccountPage>;
  getAccountTree(): Promise<AccountTreeNode[]>;
  getAccount(id: number): Promise<Account>;
  getAccountLookup(): Promise<AccountLookup[]>;
  getAccountCodeProposal(parentAccountId?: number | null): Promise<ProposedAccountCode>;
  applyCoaTemplate(request: ApplyCoaTemplateRequest): Promise<ApplyCoaTemplateResponse>;
  saveAccount(input: SaveAccountInput): Promise<Account>;
  archiveAccount(id: number, rowVersion: string): Promise<void>;
  restoreAccount(id: number, rowVersion: string): Promise<Account>;
}

export function createCoaHierarchyUseCases(repository: CoaHierarchyRepository): CoaHierarchyUseCases {
  return {
    getAccountPage: query => repository.getAccountPage(query),
    getAccountTree: () => repository.getAccountTree(),
    getAccount: id => repository.getAccount(id),
    getAccountLookup: () => repository.getAccountLookup(),
    getAccountCodeProposal: (parentAccountId) => repository.getAccountCodeProposal(parentAccountId),
    applyCoaTemplate: request => repository.applyCoaTemplate(request),
    saveAccount: ({ id, request, rowVersion }) => {
      const normalized = normalizeAccountRequest(request);
      if (id === null) return repository.createAccount(normalized);
      if (!rowVersion) throw new Error('Account rowVersion is required for update.');
      return repository.updateAccount(id, normalized, rowVersion);
    },
    archiveAccount: (id, rowVersion) => repository.archiveAccount(id, rowVersion),
    restoreAccount: (id, rowVersion) => repository.restoreAccount(id, rowVersion),
  };
}
