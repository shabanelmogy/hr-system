import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import { classifyCommandFailure, CommandFailure } from '../../../shared/data/public-api';
import {
  parseCompanyOptions,
  parseRoleOptions,
  parseUser,
  parseUserId,
  parseUserPage,
  userQueryParameters,
  type UserPage,
  type UserQuery,
  type UserRecord,
} from '../types/user';
import {
  parseUserBranchAccess,
  type ReplaceUserBranchAccessPayload,
  type UserBranchAccessRecord,
} from '../types/user-branch-access';
import { userFields, type UserMutation } from '../validation/user-mutation';

/** Domain codes the Users API reports as `errors` keys, with the field each one belongs to. */
const codeFields: Readonly<Record<string, string | null>> = {
  'User.DuplicatedEmail': 'email',
  'User.DuplicatedUserName': 'userName',
  'Role.InvalidRoles': 'roles',
  'User.InvalidCompanySelection': 'companyIds',
  'User.NoCompanyAccess': 'companyIds',
  'Tenant.UserSeatLimitReached': null,
  'Tenant.AdminSeatLimitReached': null,
  'User.CannotManageOwnAccount': null,
  'User.UserNotFound': null,
  'User.SessionRevocationFailed': null,
};

/** Pseudo field carrying a server message that belongs to the whole form. */
export const userFormMessage = '_form';

type Command = 'update' | 'changePassword' | 'toggle' | 'unlock' | 'archive' | 'restore' | 'revoke';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly origin = inject(ERP_API_ORIGIN);
  private readonly security = inject(BrowserMutationSecurity);

  constructor() {
    const url = new URL(this.origin);
    if (url.protocol !== 'https:' || url.origin !== this.origin)
      throw Error('An exact HTTPS API origin is required.');
  }

  page(input: UserQuery): Observable<UserPage> {
    return defer(() => {
      const { query, params } = userQueryParameters(input);
      return this.http
        .get<unknown>(this.origin + '/api/v1/users/getPage', { withCredentials: true, params })
        .pipe(
          timeout(10000),
          map((value) => parseUserPage(value, query)),
        );
    });
  }

  companyOptions() {
    return this.http
      .get<unknown>(this.origin + '/api/v1/users/getCompanyOptions', { withCredentials: true })
      .pipe(timeout(10000), map(parseCompanyOptions));
  }

  roles() {
    return this.http
      .get<unknown>(this.origin + '/api/v1/roles/getAll', { withCredentials: true })
      .pipe(timeout(10000), map(parseRoleOptions));
  }

  branchAccess(userId: string): Observable<UserBranchAccessRecord> {
    return defer(() => {
      const id = encodeURIComponent(parseUserId(userId));
      return this.http
        .get<unknown>(this.origin + '/api/v1/user-branch-access/' + id, { withCredentials: true })
        .pipe(timeout(10000), map(parseUserBranchAccess));
    });
  }

  replaceBranchAccess(userId: string, payload: ReplaceUserBranchAccessPayload): Observable<void> {
    return defer(() => {
      const id = encodeURIComponent(parseUserId(userId));
      return this.send('PUT', '/api/v1/user-branch-access/' + id, payload, 204).pipe(
        map(() => undefined),
      );
    });
  }

  create(payload: UserMutation & { readonly password: string }): Observable<UserRecord> {
    return this.send('POST', '/api/v1/users/add', payload, 201).pipe(
      map((body) => {
        const user = parseUser(body);
        if (user.lifecycleStatus !== 'active') throw Error('Invalid created user lifecycle');
        return user;
      }),
    );
  }

  update(id: string, payload: UserMutation) {
    return this.command('update', id, payload);
  }
  changePassword(id: string, password: string, confirmPassword: string) {
    return this.command('changePassword', id, { newPassword: password, confirmPassword });
  }
  toggle(id: string) {
    return this.command('toggle', id, null);
  }
  unlock(id: string) {
    return this.command('unlock', id, null);
  }
  archive(id: string, reason: string) {
    return this.command('archive', id, { reason });
  }
  restore(id: string) {
    return this.command('restore', id, null);
  }
  revokeSessions(id: string) {
    return this.command('revoke', id, null);
  }

  private command(action: Command, input: string, body: unknown): Observable<void> {
    return defer(() => {
      const id = encodeURIComponent(parseUserId(input));
      const [method, path] =
        action === 'archive' || action === 'restore'
          ? (['POST', '/api/v1/users/' + action + '/' + id] as const)
          : action === 'revoke'
            ? (['PUT', '/api/v1/auth/revokeRefreshTokenByUserId?userId=' + id] as const)
            : (['PUT', '/api/v1/users/' + action + '/' + id] as const);
      return this.send(method, path, body, 204).pipe(map(() => undefined));
    });
  }

  private send(method: 'POST' | 'PUT', path: string, body: unknown, expected: number) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.origin + path, {
            body,
            withCredentials: true,
            observe: 'response',
            headers: { 'X-ERP-XSRF': token },
          });
        }),
        timeout(10000),
        map((response) => {
          if (response.status !== expected) throw Error('Invalid user command status');
          return response.body;
        }),
        catchError((error: unknown) => throwError(() => userCommandFailure(error, dispatched))),
      );
    });
  }
}

/**
 * Field errors from validation keys, plus known domain codes mapped onto their field with the
 * server's localized description (same mapping as web-next `applyApiFieldErrors`).
 */
export function userCommandFailure(error: unknown, dispatched: boolean): CommandFailure {
  const failure = classifyCommandFailure(error, dispatched, userFields);
  const fieldErrors = { ...failure.fieldErrors };
  const body: unknown = error instanceof HttpErrorResponse ? error.error : null;
  const errors =
    failure.outcome === 'rejected' &&
    typeof body === 'object' &&
    body !== null &&
    'errors' in body &&
    typeof body.errors === 'object' &&
    body.errors !== null
      ? (body.errors as Record<string, unknown>)
      : {};
  for (const [code, value] of Object.entries(errors)) {
    const field = codeFields[code];
    const message = Array.isArray(value) ? value.find((item) => typeof item === 'string') : null;
    if (!(code in codeFields) || typeof message !== 'string' || !message.trim()) continue;
    if (message.length > 500) continue;
    // Codes without a field (seat limit, own account, not found) become the form message.
    fieldErrors[field ?? userFormMessage] ??= message;
  }
  return new CommandFailure(
    failure.outcome,
    failure.status,
    fieldErrors,
    failure.codes.filter((code) => code in codeFields),
  );
}
