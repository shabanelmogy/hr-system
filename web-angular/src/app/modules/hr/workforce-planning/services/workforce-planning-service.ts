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
  parseAmendmentDetail,
  parseAmendmentPage,
  parseEnvelopeDetail,
  parseEnvelopePage,
  parseHiringTrace,
  parseLookups,
  parsePlanCommitmentPage,
  parseSourcePlan,
  parseSourcePlansPage,
  parseStaffingRequestDetail,
  parseStaffingRequestPage,
  parseWorkforceBudgetDetail,
  parseWorkforceBudgetPage,
  parseWorkforcePlanDetail,
  parseWorkforcePlanPage,
  type EnvelopeAmendmentMutation,
  type EnvelopeAmendmentQuery,
  type PlanCommitmentQuery,
  type PositionEnvelopeQuery,
  type StaffingRequestCloseReason,
  type StaffingRequestMutation,
  type StaffingRequestQuery,
  type WorkforceBudgetMutation,
  type WorkforceBudgetQuery,
  type WorkforcePlanMutation,
  type WorkforcePlanQuery,
} from '../types/workforce-planning';

@Injectable({ providedIn: 'root' })
export class WorkforcePlanningService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN);

  private readonly plansUrl = () => `${this.origin}/api/v1/workforce-planning/plans`;
  private readonly budgetsUrl = () => `${this.origin}/api/v1/workforce-planning/budgets`;
  private readonly envelopesUrl = () =>
    `${this.origin}/api/v1/workforce-planning/position-envelopes`;
  private readonly amendmentsUrl = () =>
    `${this.origin}/api/v1/workforce-planning/envelope-amendments`;
  private readonly staffingUrl = () => `${this.origin}/api/v1/workforce-planning/staffing-requests`;
  private readonly traceUrl = () => `${this.origin}/api/v1/workforce-planning/trace`;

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

  // Lookups
  fiscalYearLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/fiscal-years/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseLookups));
  }

  positionLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/organizational-structure/positions/lookup`, {
        withCredentials: true,
      })
      .pipe(timeout(10_000), map(parseLookups));
  }

  branchLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/branches/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseLookups));
  }

  // Plans
  planPage(query: WorkforcePlanQuery) {
    return this.http
      .get<unknown>(this.plansUrl(), {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          sortBy: query.sortBy,
          sortDirection: query.sortDirection,
          ...(query.fiscalYearId != null ? { fiscalYearId: query.fiscalYearId } : {}),
          ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
          ...(query.recordStatus ? { recordStatus: query.recordStatus } : {}),
          ...(query.search ? { search: query.search } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseWorkforcePlanPage));
  }

  planDetail(id: number) {
    return this.http
      .get<unknown>(`${this.plansUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseWorkforcePlanDetail));
  }

  createPlan(body: WorkforcePlanMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.plansUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseWorkforcePlanDetail));
  }

  updatePlan(
    id: number,
    body: Omit<WorkforcePlanMutation, 'planCode' | 'fiscalYearId'> & { rowVersion: string },
  ) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.plansUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseWorkforcePlanDetail));
  }

  archivePlan(id: number, rowVersion: string) {
    return this.send((csrf) =>
      this.http.delete<unknown>(`${this.plansUrl()}/${id}`, {
        withCredentials: true,
        headers: this.headers(csrf),
        body: { rowVersion },
      }),
    );
  }

  planAction(
    id: number,
    action: 'restore' | 'submit' | 'begin-review' | 'approve' | 'revisions',
    rowVersion: string,
  ) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.plansUrl()}/${id}/${action}`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseWorkforcePlanDetail));
  }

  rejectPlan(id: number, rowVersion: string, reason: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.plansUrl()}/${id}/reject`,
        { rowVersion, reason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseWorkforcePlanDetail));
  }

  // Budgets
  budgetPage(query: WorkforceBudgetQuery) {
    return this.http
      .get<unknown>(this.budgetsUrl(), {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          sortBy: query.sortBy,
          sortDirection: query.sortDirection,
          ...(query.fiscalYearId != null ? { fiscalYearId: query.fiscalYearId } : {}),
          ...(query.workforcePlanId != null ? { workforcePlanId: query.workforcePlanId } : {}),
          ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
          ...(query.search ? { search: query.search } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseWorkforceBudgetPage));
  }

  budgetDetail(id: number) {
    return this.http
      .get<unknown>(`${this.budgetsUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseWorkforceBudgetDetail));
  }

  budgetSourcePlans() {
    return this.http
      .get<unknown>(`${this.budgetsUrl()}/source-plans`, {
        withCredentials: true,
        params: { pageNumber: 1, pageSize: 100 },
      })
      .pipe(timeout(10_000), map(parseSourcePlansPage));
  }

  budgetSourcePlan(planId: number) {
    return this.http
      .get<unknown>(`${this.budgetsUrl()}/source-plans/${planId}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseSourcePlan));
  }

  createBudget(body: WorkforceBudgetMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.budgetsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseWorkforceBudgetDetail));
  }

  updateBudget(
    id: number,
    body: {
      currencyCode: string;
      lines: WorkforceBudgetMutation['lines'];
      rowVersion: string;
    },
  ) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.budgetsUrl()}/${id}`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseWorkforceBudgetDetail));
  }

  budgetAction(id: number, action: 'submit' | 'approve', rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.budgetsUrl()}/${id}/${action}`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseWorkforceBudgetDetail));
  }

  rejectBudget(id: number, rowVersion: string, reason: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.budgetsUrl()}/${id}/reject`,
        { rowVersion, reason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseWorkforceBudgetDetail));
  }

  // Envelopes
  envelopePage(query: PositionEnvelopeQuery) {
    return this.http
      .get<unknown>(this.envelopesUrl(), {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          sortBy: query.sortBy,
          sortDirection: query.sortDirection,
          ...(query.fiscalYearId != null ? { fiscalYearId: query.fiscalYearId } : {}),
          ...(query.search ? { search: query.search } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseEnvelopePage));
  }

  envelopeDetail(id: number) {
    return this.http
      .get<unknown>(`${this.envelopesUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseEnvelopeDetail));
  }

  // Amendments
  amendmentPage(query: EnvelopeAmendmentQuery) {
    return this.http
      .get<unknown>(this.amendmentsUrl(), {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          sortBy: query.sortBy,
          sortDirection: query.sortDirection,
          ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
          ...(query.search ? { search: query.search } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseAmendmentPage));
  }

  amendmentDetail(id: number) {
    return this.http
      .get<unknown>(`${this.amendmentsUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseAmendmentDetail));
  }

  createAmendment(body: EnvelopeAmendmentMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.amendmentsUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseAmendmentDetail));
  }

  amendmentAction(id: number, action: 'submit' | 'approve', rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.amendmentsUrl()}/${id}/${action}`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseAmendmentDetail));
  }

  rejectAmendment(id: number, rowVersion: string, reason: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.amendmentsUrl()}/${id}/reject`,
        { rowVersion, reason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseAmendmentDetail));
  }

  // Staffing Requests
  staffingRequestPage(query: StaffingRequestQuery) {
    return this.http
      .get<unknown>(this.staffingUrl(), {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          sortBy: query.sortBy,
          sortDirection: query.sortDirection,
          ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
          ...(query.search ? { search: query.search } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseStaffingRequestPage));
  }

  staffingRequestDetail(id: number) {
    return this.http
      .get<unknown>(`${this.staffingUrl()}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseStaffingRequestDetail));
  }

  createStaffingRequest(body: StaffingRequestMutation) {
    return this.send((csrf) =>
      this.http.post<unknown>(this.staffingUrl(), body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseStaffingRequestDetail));
  }

  staffingRequestAction(id: number, action: 'submit' | 'approve', rowVersion: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.staffingUrl()}/${id}/${action}`,
        { rowVersion },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseStaffingRequestDetail));
  }

  rejectStaffingRequest(id: number, rowVersion: string, reason: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.staffingUrl()}/${id}/reject`,
        { rowVersion, reason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseStaffingRequestDetail));
  }

  closeStaffingRequest(id: number, rowVersion: string, closeReason: StaffingRequestCloseReason) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.staffingUrl()}/${id}/close`,
        { rowVersion, closeReason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseStaffingRequestDetail));
  }

  // Trace & Commitment
  trace(kind: 'application' | 'offer' | 'employee', id: number) {
    return this.http
      .get<unknown>(`${this.traceUrl()}/${kind}/${id}`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseHiringTrace));
  }

  planCommitment(query: PlanCommitmentQuery) {
    return this.http
      .get<unknown>(`${this.traceUrl()}/plan-commitment`, {
        withCredentials: true,
        params: {
          fiscalYearId: query.fiscalYearId,
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
        },
      })
      .pipe(timeout(10_000), map(parsePlanCommitmentPage));
  }
}
