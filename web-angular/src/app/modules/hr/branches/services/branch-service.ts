import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  emptyBranchDraft,
  parseBranch,
  parseBranchPage,
  type Branch,
  type BranchDraft,
  type BranchQuery,
} from '../types/branch';

@Injectable({ providedIn: 'root' })
export class BranchService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly url = inject(ERP_API_ORIGIN) + '/api/v1/organizational-structure/branches';

  page(query: BranchQuery) {
    return this.http
      .get<unknown>(this.url, { withCredentials: true, params: query })
      .pipe(timeout(10000), map(parseBranchPage));
  }

  detail(id: number) {
    return this.http.get<unknown>(this.url + '/' + id, { withCredentials: true }).pipe(
      timeout(10000),
      map((body) => {
        const row = parseBranch(body);
        if (row.id !== id) throw Error('Unexpected branch identity');
        return row;
      }),
    );
  }

  save(draft: BranchDraft, row: Branch | null) {
    const body = {
      code: draft.code.trim(),
      nameEn: draft.nameEn.trim(),
      nameAr: draft.nameAr.trim(),
      timeZoneId: draft.timeZoneId.trim() || 'UTC',
      openedOn: draft.openedOn || null,
      email: draft.email.trim() || null,
      phone: draft.phone.trim() || null,
      isHeadquarters: draft.isHeadquarters,
      managerId: row?.managerId ?? null,
    };
    return this.send(row ? 'PUT' : 'POST', row ? '/' + row.id : '', body, row ? 200 : 201).pipe(
      map(parseBranch),
    );
  }

  lifecycle(row: Branch) {
    return row.isDeleted
      ? this.send('POST', '/' + row.id + '/restore', null, 204)
      : this.send('DELETE', '/' + row.id, null, 204);
  }

  private send(method: string, path: string, body: unknown, status: number) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.url + path, {
            body,
            observe: 'response',
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10000),
        map((response) => {
          if (response.status !== status) throw Error('Unexpected branch command response');
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() =>
            classifyCommandFailure(error, dispatched, Object.keys(emptyBranchDraft)),
          ),
        ),
      );
    });
  }
}
