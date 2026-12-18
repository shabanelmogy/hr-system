import { HttpClient, type HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  discoveredCrystalReportListSchema,
  parseContentDispositionFilename,
  supportedCrystalEntityListSchema,
  tenantCrystalReportAccessListSchema,
  tenantCrystalReportDetailSchema,
  tenantCrystalReportPageSchema,
  tenantCrystalReportRoleOptionListSchema,
  tenantCrystalReportVersionSchema,
  type TenantCrystalReportRight,
  type TenantCrystalReportStatus,
} from '../types/tenant-crystal-report';

@Injectable({ providedIn: 'root' })
export class TenantCrystalReportManagerService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly base = inject(ERP_API_ORIGIN) + '/api/v1/crystal-reports';

  listSupportedEntities() {
    return this.http
      .get<unknown>(this.base + '/supported-entities', { withCredentials: true })
      .pipe(
        timeout(10000),
        map((body) => supportedCrystalEntityListSchema.parse(body)),
      );
  }

  listForManagement(query: {
    entityKey?: string;
    search?: string;
    status?: TenantCrystalReportStatus | '';
    page: number;
    pageSize: number;
  }) {
    const params: Record<string, string | number> = {
      page: query.page,
      pageSize: query.pageSize,
    };
    if (query.entityKey) params['entityKey'] = query.entityKey;
    if (query.search) params['search'] = query.search;
    if (query.status) params['status'] = query.status;
    return this.http.get<unknown>(this.base + '/manage', { withCredentials: true, params }).pipe(
      timeout(15000),
      map((body) => tenantCrystalReportPageSchema.parse(body)),
    );
  }

  getDetail(id: string) {
    return this.http
      .get<unknown>(this.base + '/manage/' + encodeURIComponent(id), { withCredentials: true })
      .pipe(
        timeout(15000),
        map((body) => tenantCrystalReportDetailSchema.parse(body)),
      );
  }

  listDeploymentCandidates(entityKey?: string) {
    const params: Record<string, string> = entityKey ? { entityKey } : {};
    return this.http
      .get<unknown>(this.base + '/deployment-candidates', { withCredentials: true, params })
      .pipe(
        timeout(40000),
        map((body) => discoveredCrystalReportListSchema.parse(body)),
      );
  }

  importDeployment(request: { sourceId: string; expectedSha256: string; description?: string }) {
    return this.mutate('POST', '/deployment-imports', request, (body) =>
      tenantCrystalReportDetailSchema.parse(body),
    );
  }

  create(request: { entityKey: string; description?: string; file: File }) {
    const body = new FormData();
    body.append('entityKey', request.entityKey);
    if (request.description) body.append('description', request.description);
    body.append('file', request.file, request.file.name);
    return this.mutate('POST', '', body, (response) =>
      tenantCrystalReportDetailSchema.parse(response),
    );
  }

  uploadVersion(id: string, file: File) {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.mutate('POST', '/' + encodeURIComponent(id) + '/versions', body, (response) =>
      tenantCrystalReportVersionSchema.parse(response),
    );
  }

  publishVersion(id: string, versionId: string, rowVersion: string) {
    return this.mutate(
      'POST',
      `/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}/publish`,
      { rowVersion },
      (response) => tenantCrystalReportDetailSchema.parse(response),
    );
  }

  revalidateVersion(id: string, versionId: string) {
    return this.mutate(
      'POST',
      `/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}/revalidate`,
      {},
      (response) => tenantCrystalReportVersionSchema.parse(response),
    );
  }

  listGrantRoleOptions() {
    return this.http
      .get<unknown>(this.base + '/grant-role-options', { withCredentials: true })
      .pipe(
        timeout(10000),
        map((body) => tenantCrystalReportRoleOptionListSchema.parse(body)),
      );
  }

  saveAccess(
    id: string,
    grants: readonly { roleId: string; rights: readonly TenantCrystalReportRight[] }[],
    rowVersion: string,
  ) {
    return this.mutate(
      'PUT',
      `/${encodeURIComponent(id)}/access`,
      { rowVersion, grants },
      (response) => tenantCrystalReportAccessListSchema.parse(response),
    );
  }

  archive(id: string, rowVersion: string) {
    return this.mutate('DELETE', '/' + encodeURIComponent(id), { rowVersion }, () => undefined);
  }

  downloadPublished(id: string, fallbackName: string) {
    return this.download('/' + encodeURIComponent(id) + '/download', fallbackName);
  }

  downloadVersion(id: string, versionId: string, fallbackName: string) {
    return this.download(
      `/${encodeURIComponent(id)}/versions/${encodeURIComponent(versionId)}/download`,
      fallbackName,
    );
  }

  private download(path: string, fallbackName: string) {
    return this.http
      .get(this.base + path, {
        withCredentials: true,
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        timeout(120000),
        map((response: HttpResponse<Blob>) => {
          if (!response.body) throw new Error('Missing report download payload.');
          return {
            blob: response.body,
            fileName: parseContentDispositionFilename(
              response.headers.get('content-disposition'),
              fallbackName,
            ),
          };
        }),
      );
  }

  private mutate<T>(
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body: unknown,
    parse: (value: unknown) => T,
  ) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.base + path, {
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
            body,
          });
        }),
        timeout(120000),
        map(parse),
        catchError((error: unknown) =>
          throwError(() => classifyCommandFailure(error, dispatched, [])),
        ),
      );
    });
  }
}
