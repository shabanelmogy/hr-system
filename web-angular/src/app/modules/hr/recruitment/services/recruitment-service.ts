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
  parseApplication,
  parseApplicationPage,
  parseDashboard,
  parseLookups,
  parseOffer,
  parseOfferPage,
  parseOpening,
  parseOpeningPage,
  parseRequisition,
  parseRequisitionPage,
  parseSettings,
  parseStaffingOptions,
  type RecruitmentSettings,
} from '../types/recruitment';

@Injectable({ providedIn: 'root' })
export class RecruitmentService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN);
  private readonly base = () => `${this.origin}/api/v1/recruitment`;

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

  dashboard() {
    return this.http
      .get<unknown>(`${this.base()}/dashboard/summary`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseDashboard));
  }

  branchLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/branches/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseLookups));
  }

  departmentLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/organizational-structure/departments/lookup`, {
        withCredentials: true,
      })
      .pipe(timeout(10_000), map(parseLookups));
  }

  positionLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/organizational-structure/positions/lookup`, {
        withCredentials: true,
      })
      .pipe(timeout(10_000), map(parseLookups));
  }

  staffingOptions() {
    return this.http
      .get<unknown>(`${this.base()}/requisitions/staffing-request-options`, {
        withCredentials: true,
      })
      .pipe(timeout(10_000), map(parseStaffingOptions));
  }

  // Requisitions
  requisitions(pageNumber: number, pageSize: number, search?: string) {
    return this.http
      .get<unknown>(`${this.base()}/requisitions`, {
        withCredentials: true,
        params: { pageNumber, pageSize, ...(search ? { search } : {}) },
      })
      .pipe(timeout(10_000), map(parseRequisitionPage));
  }

  createRequisition(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/requisitions`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseRequisition));
  }

  requisitionAction(
    id: number,
    action: 'submit' | 'approve' | 'reject' | 'cancel',
    reason?: string,
  ) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.base()}/requisitions/${id}/${action}`,
        reason ? { reason } : {},
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseRequisition));
  }

  // Openings
  openings(pageNumber: number, pageSize: number, search?: string) {
    return this.http
      .get<unknown>(`${this.base()}/openings`, {
        withCredentials: true,
        params: { pageNumber, pageSize, ...(search ? { search } : {}) },
      })
      .pipe(timeout(10_000), map(parseOpeningPage));
  }

  createOpening(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/openings`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseOpening));
  }

  openingAction(id: number, action: 'open' | 'pause' | 'close', reason?: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/openings/${id}/${action}`, reason ? { reason } : {}, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseOpening));
  }

  // Candidates & Applications
  createCandidate(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/candidates`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(
      map((raw) => {
        const id = raw && typeof raw === 'object' && 'id' in raw ? Number(raw.id) : 0;
        return { id };
      }),
    );
  }

  applications(pageNumber: number, pageSize: number, search?: string, jobOpeningId?: number) {
    return this.http
      .get<unknown>(`${this.base()}/applications`, {
        withCredentials: true,
        params: {
          pageNumber,
          pageSize,
          ...(search ? { search } : {}),
          ...(jobOpeningId != null ? { jobOpeningId } : {}),
        },
      })
      .pipe(timeout(10_000), map(parseApplicationPage));
  }

  submitApplication(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/applications`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseApplication));
  }

  moveApplicationStage(id: number, targetStatus: number, reason?: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.base()}/applications/${id}/move-stage`,
        { targetStatus, ...(reason ? { reason } : {}) },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseApplication));
  }

  rejectApplication(id: number, reason: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.base()}/applications/${id}/reject`,
        { reason },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseApplication));
  }

  hireApplication(id: number, employeeNumber: string) {
    return this.send((csrf) =>
      this.http.post<unknown>(
        `${this.base()}/applications/${id}/hire`,
        { employeeNumber },
        { withCredentials: true, headers: this.headers(csrf) },
      ),
    ).pipe(map(parseApplication));
  }

  // Interviews
  scheduleInterview(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/interviews`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    );
  }

  // Offers
  offers(pageNumber: number, pageSize: number) {
    return this.http
      .get<unknown>(`${this.base()}/offers`, {
        withCredentials: true,
        params: { pageNumber, pageSize },
      })
      .pipe(timeout(10_000), map(parseOfferPage));
  }

  createOffer(body: Record<string, unknown>) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/offers`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseOffer));
  }

  offerAction(
    id: number,
    action: 'submit' | 'approve' | 'reject' | 'issue' | 'accept' | 'decline',
    reason?: string,
  ) {
    return this.send((csrf) =>
      this.http.post<unknown>(`${this.base()}/offers/${id}/${action}`, reason ? { reason } : {}, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseOffer));
  }

  // Settings
  settings() {
    return this.http
      .get<unknown>(`${this.base()}/settings`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseSettings));
  }

  updateSettings(body: RecruitmentSettings) {
    return this.send((csrf) =>
      this.http.put<unknown>(`${this.base()}/settings`, body, {
        withCredentials: true,
        headers: this.headers(csrf),
      }),
    ).pipe(map(parseSettings));
  }
}
