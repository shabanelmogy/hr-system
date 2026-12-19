import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import * as z from 'zod/mini';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  attendanceAgentSchema,
  attendanceBranchSchema,
  attendanceDevicePageSchema,
  attendanceDeviceSchema,
  createdAgentSchema,
  deviceTestSchema,
  draftToDevicePayload,
  emptyDeviceDraft,
  providerSchema,
  pullRunPageSchema,
  rawAttendancePunchPageSchema,
  rawDeviceUserPageSchema,
  type AttendanceDeviceDraft,
  type AttendanceDeviceQuery,
  type CredentialsDraft,
} from '../types/attendance-device';

export type RawQuery = {
  pageNumber: number;
  pageSize: number;
  search?: string;
  deviceId?: number;
  externalCode?: string;
  status?: string;
};

@Injectable({ providedIn: 'root' })
export class AttendanceDeviceService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN);
  private readonly base = `${this.origin}/api/v1/attendance-devices`;

  devices(query: AttendanceDeviceQuery) {
    return this.http
      .get<unknown>(this.base, {
        withCredentials: true,
        params: {
          pageNumber: query.pageNumber,
          pageSize: query.pageSize,
          ...(query.search.trim() ? { search: query.search.trim() } : {}),
        },
      })
      .pipe(
        timeout(10_000),
        map((body) => attendanceDevicePageSchema.parse(body)),
      );
  }

  device(id: number) {
    return this.http.get<unknown>(`${this.base}/${id}`, { withCredentials: true }).pipe(
      timeout(10_000),
      map((body) => attendanceDeviceSchema.parse(body)),
    );
  }

  providers() {
    return this.http.get<unknown>(`${this.base}/providers`, { withCredentials: true }).pipe(
      timeout(10_000),
      map((body) => z.array(providerSchema).parse(body)),
    );
  }

  branches() {
    return this.http.get<unknown>(`${this.base}/branches`, { withCredentials: true }).pipe(
      timeout(10_000),
      map((body) => z.array(attendanceBranchSchema).parse(body)),
    );
  }

  agents() {
    return this.http.get<unknown>(`${this.base}/agents`, { withCredentials: true }).pipe(
      timeout(10_000),
      map((body) => z.array(attendanceAgentSchema).parse(body)),
    );
  }

  createDevice(draft: AttendanceDeviceDraft) {
    return this.send(this.base, 'POST', '', draftToDevicePayload(draft), 201).pipe(
      map((body) => attendanceDeviceSchema.parse(body)),
    );
  }

  updateDevice(id: number, draft: AttendanceDeviceDraft, rowVersion: string) {
    return this.send(
      this.base,
      'PUT',
      `/${id}`,
      { ...draftToDevicePayload(draft), rowVersion },
      200,
    ).pipe(map((body) => attendanceDeviceSchema.parse(body)));
  }

  setEnabled(id: number, enabled: boolean, rowVersion: string) {
    return this.send(this.base, 'PATCH', `/${id}/enabled`, { enabled, rowVersion }, 204);
  }

  updateCredentials(id: number, draft: CredentialsDraft) {
    return this.send(
      this.base,
      'PUT',
      `/${id}/credentials`,
      {
        commKey: draft.commKey.trim() || null,
        password: draft.password.trim() || null,
        token: draft.token.trim() || null,
      },
      204,
    );
  }

  createAgent(name: string) {
    return this.send(this.base, 'POST', '/agents', { name: name.trim() }, 200).pipe(
      map((body) => createdAgentSchema.parse(body)),
    );
  }

  testDevice(id: number) {
    return this.send(this.base, 'POST', `/${id}/test`, {}, 200).pipe(
      map((body) => deviceTestSchema.parse(body)),
    );
  }

  pullUsers(id: number) {
    return this.send(
      this.base,
      'POST',
      `/${id}/pull-users`,
      { fromUtc: null, toUtc: null, operationId: crypto.randomUUID() },
      202,
    );
  }

  pullAttendance(id: number, fromUtc: string | null = null, toUtc: string | null = null) {
    return this.send(
      this.base,
      'POST',
      `/${id}/pull-attendance`,
      { fromUtc, toUtc, operationId: crypto.randomUUID() },
      202,
    );
  }

  rawUsers(query: RawQuery) {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/attendance-device-users`, {
        withCredentials: true,
        params: this.toParams(query),
      })
      .pipe(
        timeout(10_000),
        map((body) => rawDeviceUserPageSchema.parse(body)),
      );
  }

  rawPunches(query: RawQuery) {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/raw-attendance-punches`, {
        withCredentials: true,
        params: this.toParams(query),
      })
      .pipe(
        timeout(10_000),
        map((body) => rawAttendancePunchPageSchema.parse(body)),
      );
  }

  pullRuns(query: RawQuery) {
    return this.http
      .get<unknown>(`${this.origin}/api/v1/device-pull-runs`, {
        withCredentials: true,
        params: this.toParams(query),
      })
      .pipe(
        timeout(10_000),
        map((body) => pullRunPageSchema.parse(body)),
      );
  }

  private toParams(query: RawQuery): Record<string, string | number> {
    const params: Record<string, string | number> = {
      pageNumber: query.pageNumber,
      pageSize: query.pageSize,
    };
    if (query.search?.trim()) params['search'] = query.search.trim();
    if (query.deviceId != null) params['deviceId'] = query.deviceId;
    if (query.externalCode?.trim()) params['externalCode'] = query.externalCode.trim();
    if (query.status?.trim()) params['status'] = query.status.trim();
    return params;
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
            throw Error('Unexpected attendance device command response');
          }
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() =>
            classifyCommandFailure(error, dispatched, Object.keys(emptyDeviceDraft)),
          ),
        ),
      );
    });
  }
}
