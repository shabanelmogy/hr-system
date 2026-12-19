import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  draftToOrgMutation,
  emptyOrgDraft,
  parseOrgItem,
  parseOrgLookups,
  parseOrgPage,
  type OrgDraft,
  type OrgItem,
  type OrgQuery,
  type OrgResource,
} from '../types/org-structure';

@Injectable({ providedIn: 'root' })
export class OrgStructureService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN);

  private resourceUrl(resource: OrgResource): string {
    return `${this.origin}/api/v1/organizational-structure/${resource}`;
  }

  page(resource: OrgResource, query: OrgQuery) {
    return this.http
      .get<unknown>(this.resourceUrl(resource), { withCredentials: true, params: query })
      .pipe(timeout(10_000), map(parseOrgPage));
  }

  detail(resource: OrgResource, id: number) {
    return this.http
      .get<unknown>(`${this.resourceUrl(resource)}/${id}`, { withCredentials: true })
      .pipe(
        timeout(10_000),
        map((body) => {
          const row = parseOrgItem(body);
          if (row.id !== id) throw Error('Unexpected organizational record identity');
          return row;
        }),
      );
  }

  lookup(resource: OrgResource, parentId?: number) {
    return this.http
      .get<unknown>(`${this.resourceUrl(resource)}/lookup`, {
        withCredentials: true,
        ...(parentId != null ? { params: { parentId } } : {}),
      })
      .pipe(timeout(10_000), map(parseOrgLookups));
  }

  branchLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/branches/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseOrgLookups));
  }

  costCenterLookup() {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/cost-centers/lookup`, { withCredentials: true })
      .pipe(timeout(10_000), map(parseOrgLookups));
  }

  save(resource: OrgResource, draft: OrgDraft, row: OrgItem | null) {
    const body = draftToOrgMutation(resource, draft);
    return this.send(
      this.resourceUrl(resource),
      row ? 'PUT' : 'POST',
      row ? `/${row.id}` : '',
      body,
      row ? 200 : 201,
    ).pipe(map(parseOrgItem));
  }

  lifecycle(resource: OrgResource, row: OrgItem) {
    return row.isDeleted
      ? this.send(this.resourceUrl(resource), 'POST', `/${row.id}/restore`, null, 204)
      : this.send(this.resourceUrl(resource), 'DELETE', `/${row.id}`, null, 204);
  }

  approveJobDescription(id: number, effectiveDate: string, expiryDate: string | null) {
    return this.send(
      this.resourceUrl('job-descriptions'),
      'POST',
      `/${id}/approve`,
      { effectiveDate, expiryDate },
      200,
    ).pipe(map(parseOrgItem));
  }

  rejectJobDescription(id: number, reason: string) {
    return this.send(
      this.resourceUrl('job-descriptions'),
      'POST',
      `/${id}/reject`,
      { reason: reason.trim() },
      200,
    ).pipe(map(parseOrgItem));
  }

  private send(baseUrl: string, method: string, path: string, body: unknown, status: number) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, baseUrl + path, {
            body,
            observe: 'response',
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10_000),
        map((response) => {
          if (response.status !== status) {
            throw Error('Unexpected organizational command response');
          }
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() => classifyCommandFailure(error, dispatched, Object.keys(emptyOrgDraft))),
        ),
      );
    });
  }
}
