import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { from, map, switchMap, timeout } from 'rxjs';
import * as z from 'zod/mini';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { validatePdfDocument } from '../../../../shared/data/public-api';

const catalogSchema = z.array(
  z.object({
    id: z.uuid(),
    entityKey: z.string(),
    displayName: z.string(),
    summaryTitle: z.nullable(z.string()),
    summarySubject: z.nullable(z.string()),
    isPublished: z.boolean(),
    isArchived: z.boolean(),
  }),
);
export type TenantReport = z.infer<typeof catalogSchema>[number];

@Injectable({ providedIn: 'root' })
export class TenantReportService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly url = inject(ERP_API_ORIGIN) + '/api/v1/crystal-reports';

  catalog(entityKey: string) {
    return this.http.get<unknown>(this.url, { withCredentials: true, params: { entityKey } }).pipe(
      timeout(10000),
      map((data) =>
        catalogSchema
          .parse(data)
          .filter(
            (report) => report.entityKey === entityKey && report.isPublished && !report.isArchived,
          ),
      ),
    );
  }

  render(report: TenantReport, language: 'ar' | 'en', filters: Readonly<Record<string, string>>) {
    return from(this.security.csrf(true)).pipe(
      switchMap((token) =>
        this.http.post(
          this.url + '/' + encodeURIComponent(report.id) + '/render',
          { language, filters },
          { headers: { 'X-ERP-XSRF': token }, withCredentials: true, responseType: 'blob' },
        ),
      ),
      timeout(120000),
      switchMap((blob) => from(validatePdfDocument(blob))),
    );
  }
}
