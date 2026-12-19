import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../shared/data/public-api';
import {
  draftToAppointmentPayload,
  emptyAppointmentDraft,
  parseAppointment,
  parseAppointments,
  type AppointmentDraft,
  type AppointmentRange,
} from '../types/appointment';

@Injectable({ providedIn: 'root' })
export class AppointmentService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly baseUrl = inject(ERP_API_ORIGIN) + '/api/v1/Appointments';

  list(range: AppointmentRange) {
    return this.http
      .get<unknown>(this.baseUrl + '/GetAll', {
        withCredentials: true,
        params: { rangeStart: range.start, rangeEnd: range.end },
      })
      .pipe(timeout(10_000), map(parseAppointments));
  }

  create(draft: AppointmentDraft) {
    return this.send('POST', '/Add', draftToAppointmentPayload(draft), 200).pipe(
      map(parseAppointment),
    );
  }

  update(id: number, draft: AppointmentDraft) {
    return this.send('PUT', '/Update', { id, ...draftToAppointmentPayload(draft) }, 200).pipe(
      map(parseAppointment),
    );
  }

  delete(id: number) {
    return this.send('DELETE', `/Delete?id=${id}`, null, 204);
  }

  private send(method: string, path: string, body: unknown, expectedStatus: number) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.baseUrl + path, {
            body,
            observe: 'response',
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10_000),
        map((response) => {
          if (response.status !== expectedStatus) {
            throw Error('Unexpected appointment command response');
          }
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() =>
            classifyCommandFailure(error, dispatched, Object.keys(emptyAppointmentDraft())),
          ),
        ),
      );
    });
  }
}
