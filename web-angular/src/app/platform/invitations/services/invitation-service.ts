import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import { userCommandFailure, type UserMutation } from '../../users/assignment.public-api';
import {
  invitationId,
  parseInvitation,
  parseInvitations,
  type InvitationCommand,
} from '../types/invitation';

@Injectable({ providedIn: 'root' })
export class InvitationService {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(ERP_API_ORIGIN);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly base = this.origin + '/api/v1/userinvitations/';

  list() {
    return this.http
      .get<unknown>(this.base + 'getAll', { withCredentials: true })
      .pipe(timeout(10000), map(parseInvitations));
  }

  create(payload: UserMutation) {
    return this.send('POST', 'create', payload, 200).pipe(map(parseInvitation));
  }

  command(action: InvitationCommand, id: string) {
    return defer(() => {
      const path = action + '/' + invitationId.parse(id);
      return action === 'resend'
        ? this.send('POST', path, null, 200).pipe(
            map((body) => {
              if (parseInvitation(body).id !== id) throw Error('Unexpected invitation target');
            }),
          )
        : this.send('DELETE', path, null, 204).pipe(map(() => undefined));
    });
  }

  private send(method: 'POST' | 'DELETE', path: string, body: unknown, status: number) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.base + path, {
            body,
            withCredentials: true,
            observe: 'response',
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10000),
        map((response) => {
          if (response.status !== status) throw Error('Unexpected invitation command response');
          return response.body;
        }),
        catchError((error: unknown) => throwError(() => userCommandFailure(error, dispatched))),
      );
    });
  }
}
