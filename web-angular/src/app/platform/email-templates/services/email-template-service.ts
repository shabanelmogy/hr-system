import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { classifyCommandFailure } from '../../../shared/data/public-api';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import {
  emailPreview,
  emailTemplateId,
  parseTemplatePage,
  type EmailCriteria,
  type EmailDraft,
  type EmailTemplate,
} from '../types/email-template';

@Injectable({ providedIn: 'root' })
export class EmailTemplateService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly endpoint = inject(ERP_API_ORIGIN) + '/api/v1/company-email-templates';

  list(criteria: EmailCriteria) {
    return this.http
      .get<unknown>(this.endpoint, { withCredentials: true, params: { ...criteria } })
      .pipe(
        timeout(10000),
        map((body) => parseTemplatePage(body, criteria)),
      );
  }

  preview(row: EmailTemplate, draft?: EmailDraft) {
    return this.send('POST', row.id, '/preview', { ...draft, language: row.language }, 200).pipe(
      map((body) => emailPreview.parse(body)),
    );
  }

  save(row: EmailTemplate, draft: EmailDraft) {
    return this.send(
      'PUT',
      row.id,
      '',
      {
        ...draft,
        language: row.language,
        expectedRevision: row.revision,
      },
      204,
    );
  }

  reset(row: EmailTemplate) {
    return this.send(
      'POST',
      row.id,
      '/reset',
      {
        language: row.language,
        expectedRevision: row.revision,
      },
      204,
    );
  }

  private send(method: 'POST' | 'PUT', id: string, suffix: string, body: unknown, status: number) {
    return defer(() => {
      const target = this.endpoint + '/' + encodeURIComponent(emailTemplateId.parse(id)) + suffix;
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, target, {
            body,
            withCredentials: true,
            observe: 'response',
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10000),
        map((response) => {
          if (response.status !== status) throw Error('Unexpected email-template response');
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() =>
            classifyCommandFailure(error, dispatched, [
              'subject',
              'body',
              'request.subject',
              'request.body',
            ]),
          ),
        ),
      );
    });
  }
}
