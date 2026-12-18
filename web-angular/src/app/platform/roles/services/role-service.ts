import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { classifyCommandFailure } from '../../../shared/data/public-api';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import {
  parseRole,
  parseRoleClaims,
  parseRoles,
  parseUserPermissions,
  roleId,
  type RoleClaim,
} from '../types/role';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly base = inject(ERP_API_ORIGIN) + '/api/v1/';

  list() {
    return this.read('roles/getAll').pipe(map(parseRoles));
  }

  save(name: string, id: string | null) {
    return id === null
      ? this.send('POST', 'roles/add', { name }, 201).pipe(map(parseRole))
      : this.send('PUT', 'roles/update', { id, name }, 204);
  }

  toggle(id: string) {
    return this.send('PUT', 'roles/toggle/' + this.target(id), null, 204);
  }

  rolePermissions(id: string) {
    return this.read('roles/getRoleClaims?roleId=' + this.target(id)).pipe(
      map((body) => parseRoleClaims(body, id)),
    );
  }

  saveRolePermissions(id: string, name: string, roleClaims: readonly RoleClaim[]) {
    return this.send('PUT', 'roles/updateRoleClaims', { id, name, roleClaims }, 204);
  }

  userPermissions(id: string, companyId: number) {
    return this.read('user-permissions/' + this.target(id)).pipe(
      map((body) => parseUserPermissions(body, id, companyId)),
    );
  }

  saveUserPermissions(id: string, permissions: readonly string[], expectedRevision: number) {
    return this.send(
      'PUT',
      'user-permissions/' + this.target(id),
      { permissions, expectedRevision },
      204,
    );
  }

  private target(id: string): string {
    return encodeURIComponent(roleId.parse(id));
  }

  private read(path: string) {
    return this.http.get<unknown>(this.base + path, { withCredentials: true }).pipe(timeout(10000));
  }

  private send(method: 'POST' | 'PUT', path: string, body: unknown, status: number) {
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
          if (response.status !== status) throw Error('Unexpected authorization command response');
          return response.body;
        }),
        catchError((error: unknown) =>
          throwError(() => classifyCommandFailure(error, dispatched, ['name', 'permissions'])),
        ),
      );
    });
  }
}
