import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  catchError,
  defer,
  from,
  map,
  switchMap,
  throwError,
  timeout,
  type Observable,
} from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  parseAccountCodeProposal,
  parseAccountItem,
  parseAccountLookups,
  parseAccountMapping,
  parseAccountMappings,
  parseAccountPage,
  parseAccountTree,
  parseAccountTypeDefinition,
  parseAccountTypeDefinitionPage,
  parseAccountingSettings,
  parseApplyCoaTemplateResponse,
  parseBooks,
  parseCostCenter,
  parseCostCenterLookups,
  parseCostCenterPage,
  parseCurrency,
  parseCurrencyPage,
  parseFiscalYearDetail,
  parseFiscalYearPage,
  parseImportAccountsResponse,
  parsePostingProfile,
  parsePostingProfiles,
  parseResolveAccountPreview,
  type AccountMappingMutation,
  type AccountingCompanySettingsMutation,
  type AccountMutation,
  type AccountTypeDefinitionMutation,
  type ApplyCoaTemplateRequest,
  type CostCenterMutation,
  type CurrencyMutation,
  type FiscalYearLifecycleAction,
  type FiscalYearMutation,
  type ImportAccountRow,
  type PostingProfileMutation,
  type ResolveAccountPreviewRequest,
} from '../types/ledger-setup';

@Injectable({ providedIn: 'root' })
export class LedgerSetupService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN);

  private readonly fiscalYearsUrl = () => `${this.origin}/api/v1/fiscal-years`;
  private readonly costCentersUrl = () => `${this.origin}/api/v1/cost-centers`;
  private readonly currenciesUrl = () => `${this.origin}/api/v1/currencies`;
  private readonly accountTypesUrl = () => `${this.origin}/api/v1/account-types`;
  private readonly settingsUrl = () => `${this.origin}/api/v1/accounting-settings`;
  private readonly booksUrl = () => `${this.origin}/api/v1/accounting-books`;
  private readonly accountsUrl = () => `${this.origin}/api/v1/accounts`;
  private readonly accountMappingsUrl = () => `${this.origin}/api/v1/account-mappings`;
  private readonly postingProfilesUrl = () => `${this.origin}/api/v1/posting-profiles`;

  private send(execute: (csrf: string) => Observable<unknown>): Observable<unknown> {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((csrf) => {
          dispatched = true;
          return execute(csrf);
        }),
        timeout(15_000),
        catchError((error: unknown) => throwError(() => classifyCommandFailure(error, dispatched))),
      );
    });
  }

  private headers(csrf: string) {
    return { 'X-ERP-XSRF': csrf };
  }

  // Fiscal Years
  fiscalYears(params: {
    pageNumber: number;
    pageSize: number;
    search?: string;
    searchField?: string;
    searchOperator?: string;
    recordStatus?: string;
    lifecycleStatus?: string;
    sortBy?: string;
    sortDirection?: string;
  }) {
    return this.http
      .get<unknown>(this.fiscalYearsUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          sortBy: params.sortBy ?? 'startDate',
          sortDirection: params.sortDirection ?? 'desc',
          ...(params.search ? { search: params.search } : {}),
          ...(params.searchField ? { searchField: params.searchField } : {}),
          ...(params.searchOperator ? { searchOperator: params.searchOperator } : {}),
          ...(params.recordStatus ? { recordStatus: params.recordStatus } : {}),
          ...(params.lifecycleStatus && params.lifecycleStatus !== 'all'
            ? { lifecycleStatus: params.lifecycleStatus }
            : {}),
        },
      })
      .pipe(timeout(10_000), map(parseFiscalYearPage));
  }

  fiscalYearDetail(id: number) {
    return this.http
      .get<unknown>(`${this.fiscalYearsUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseFiscalYearDetail));
  }

  createFiscalYear(body: FiscalYearMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.fiscalYearsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseFiscalYearDetail));
  }

  updateFiscalYear(id: number, body: FiscalYearMutation & { rowVersion: string }) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.fiscalYearsUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseFiscalYearDetail));
  }

  archiveFiscalYear(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.fiscalYearsUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
        body: { rowVersion },
      }),
    );
  }

  restoreFiscalYear(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.fiscalYearsUrl()}/${id}/restore`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseFiscalYearDetail));
  }

  fiscalYearLifecycle(id: number, action: FiscalYearLifecycleAction, rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.fiscalYearsUrl()}/${id}/${action}`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseFiscalYearDetail));
  }

  // Cost Centers
  costCenters(params: {
    pageNumber: number;
    pageSize: number;
    search?: string;
    recordStatus?: string;
  }) {
    return this.http
      .get<unknown>(this.costCentersUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          ...(params.search ? { search: params.search } : {}),
          ...(params.recordStatus ? { status: params.recordStatus } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseCostCenterPage));
  }

  costCenterLookup() {
    return this.http
      .get<unknown>(`${this.costCentersUrl()}/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseCostCenterLookups));
  }

  createCostCenter(body: CostCenterMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.costCentersUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseCostCenter));
  }

  updateCostCenter(id: number, body: CostCenterMutation) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.costCentersUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseCostCenter));
  }

  archiveCostCenter(id: number) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.costCentersUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    );
  }

  restoreCostCenter(id: number) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.costCentersUrl()}/${id}/restore`,
        {},
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    );
  }

  // Currencies
  currencies(params: {
    pageNumber: number;
    pageSize: number;
    search?: string;
    recordStatus?: string;
  }) {
    return this.http
      .get<unknown>(this.currenciesUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          sortBy: 'currencyCode',
          sortDirection: 'asc',
          ...(params.search ? { search: params.search } : {}),
          ...(params.recordStatus ? { recordStatus: params.recordStatus } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseCurrencyPage));
  }

  createCurrency(body: CurrencyMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.currenciesUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseCurrency));
  }

  updateCurrency(id: number, body: CurrencyMutation & { rowVersion: string }) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.currenciesUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseCurrency));
  }

  archiveCurrency(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.currenciesUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
        body: { rowVersion },
      }),
    );
  }

  restoreCurrency(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.currenciesUrl()}/${id}/restore`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseCurrency));
  }

  // Dynamic AccountType catalog
  accountTypes(params: {
    pageNumber: number;
    pageSize: number;
    search?: string;
    recordStatus?: string;
  }) {
    return this.http
      .get<unknown>(this.accountTypesUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          sortBy: 'code',
          sortDirection: 'asc',
          ...(params.search ? { search: params.search } : {}),
          ...(params.recordStatus ? { recordStatus: params.recordStatus } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseAccountTypeDefinitionPage));
  }

  createAccountType(body: AccountTypeDefinitionMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.accountTypesUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountTypeDefinition));
  }

  updateAccountType(id: number, body: AccountTypeDefinitionMutation & { rowVersion: string }) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.accountTypesUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountTypeDefinition));
  }

  archiveAccountType(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.accountTypesUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
        body: { rowVersion },
      }),
    );
  }

  restoreAccountType(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.accountTypesUrl()}/${id}/restore`,
        { rowVersion },
        {
          withCredentials: true,
          headers: this.headers(csrf),
        },
      ),
    ).pipe(map(parseAccountTypeDefinition));
  }

  // Company Accounting Settings
  accountingSettings() {
    return this.http
      .get<unknown>(this.settingsUrl(), { withCredentials: true })
      .pipe(timeout(10_000), map(parseAccountingSettings));
  }

  saveAccountingSettings(body: AccountingCompanySettingsMutation) {
    return this.send((csrf) =>
      this.http.put<unknown>(this.settingsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountingSettings));
  }

  // Books (lookup for settings)
  books(recordStatus = 'active') {
    return this.http
      .get<unknown>(this.booksUrl(), {
        withCredentials: true,
        params: { recordStatus },
      })
      .pipe(timeout(10_000), map(parseBooks));
  }

  // Chart of Accounts
  accounts(params: {
    pageNumber: number;
    pageSize: number;
    search?: string;
    recordStatus?: string;
    sortBy?: string;
    sortDirection?: string;
  }) {
    return this.http
      .get<unknown>(this.accountsUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
          sortBy: params.sortBy ?? 'code',
          sortDirection: params.sortDirection ?? 'asc',
          ...(params.search ? { search: params.search } : {}),
          ...(params.recordStatus ? { recordStatus: params.recordStatus } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseAccountPage));
  }

  accountById(id: number) {
    return this.http
      .get<unknown>(`${this.accountsUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseAccountItem));
  }

  accountTree() {
    return this.http
      .get<unknown>(`${this.accountsUrl()}/tree`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseAccountTree));
  }

  accountLookup() {
    return this.http
      .get<unknown>(`${this.accountsUrl()}/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseAccountLookups));
  }

  accountCodeProposal(parentAccountId?: number | null) {
    return this.http
      .get<unknown>(`${this.accountsUrl()}/code-proposal`, {
        withCredentials: true,
        ...(parentAccountId ? { params: { parentAccountId } } : {}),
      })
      .pipe(timeout(10_000), map(parseAccountCodeProposal));
  }

  createAccount(body: AccountMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.accountsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountItem));
  }

  updateAccount(id: number, body: AccountMutation) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.accountsUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountItem));
  }

  archiveAccount(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.accountsUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
        body: { rowVersion },
      }),
    );
  }

  restoreAccount(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.accountsUrl()}/${id}/restore`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseAccountItem));
  }

  applyCoaTemplate(body: ApplyCoaTemplateRequest) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.accountsUrl()}/onboarding/apply-template`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseApplyCoaTemplateResponse));
  }

  importAccounts(rows: readonly ImportAccountRow[]) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.accountsUrl()}/import`,
        { rows },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseImportAccountsResponse));
  }

  // Account Determination (Link Accounts & Posting Profiles)
  accountMappings(params?: { purposeCode?: string; pageNumber?: number; pageSize?: number }) {
    const purpose = params?.purposeCode?.trim();
    return this.http
      .get<unknown>(this.accountMappingsUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params?.pageNumber ?? 1,
          pageSize: params?.pageSize ?? 500,
          ...(purpose ? { purposeCode: purpose } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseAccountMappings));
  }

  createAccountMapping(body: AccountMappingMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.accountMappingsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountMapping));
  }

  updateAccountMapping(id: number, body: AccountMappingMutation & { rowVersion: string }) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.accountMappingsUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAccountMapping));
  }

  postingProfiles(params?: { purposeCode?: string; pageNumber?: number; pageSize?: number }) {
    const purpose = params?.purposeCode?.trim();
    return this.http
      .get<unknown>(this.postingProfilesUrl(), {
        withCredentials: true,
        params: {
          pageNumber: params?.pageNumber ?? 1,
          pageSize: params?.pageSize ?? 500,
          ...(purpose ? { purposeCode: purpose } : {}),
        },
      })
      .pipe(timeout(10_000), map(parsePostingProfiles));
  }

  createPostingProfile(body: PostingProfileMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.postingProfilesUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parsePostingProfile));
  }

  updatePostingProfile(id: number, body: PostingProfileMutation & { rowVersion: string }) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.postingProfilesUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parsePostingProfile));
  }

  resolveAccountPreview(body: ResolveAccountPreviewRequest) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.postingProfilesUrl()}/resolve-preview`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseResolveAccountPreview));
  }
}
