import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../../platform/auth/session.public-api';
import { classifyCommandFailure } from '../../../../../shared/data/public-api';
import {
  addressTypeFields,
  addressTypePayload,
  parseAddressType,
  parseAddressTypePage,
  type AddressType,
  type AddressTypeDraft,
  type AddressTypeQuery,
} from '../types/address-type';

@Injectable({ providedIn: 'root' })
export class AddressTypeService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly url = inject(ERP_API_ORIGIN) + '/api/v1/addresstypes';

  page(query: AddressTypeQuery) {
    return this.http
      .get<unknown>(this.url, { withCredentials: true, params: query })
      .pipe(timeout(10000), map(parseAddressTypePage));
  }

  detail(id: number) {
    return this.http.get<unknown>(this.url + '/' + id, { withCredentials: true }).pipe(
      timeout(10000),
      map((body) => {
        const row = parseAddressType(body);
        if (row.id !== id) throw Error('Unexpected address type identity');
        return row;
      }),
    );
  }

  save(draft: AddressTypeDraft, row: AddressType | null) {
    const body = addressTypePayload(draft);
    return this.send(
      row ? 'PUT' : 'POST',
      row ? '/' + row.id : '',
      body,
      row ? 200 : 201,
      (response) => {
        const saved = parseAddressType(response);
        if (row && saved.id !== row.id) throw Error('Unexpected saved address type');
        return saved;
      },
    );
  }

  lifecycle(row: AddressType) {
    return row.isDeleted
      ? this.send('POST', '/' + row.id + '/restore', null, 204, () => undefined)
      : this.send('DELETE', '/' + row.id, null, 204, () => undefined);
  }

  bulkArchive(ids: readonly number[]) {
    return this.send('POST', '/bulk-archive', { ids }, 200, (response) =>
      this.expectCount(response, 'archivedCount', ids.length),
    );
  }

  bulkCreate(drafts: readonly AddressTypeDraft[]) {
    return this.send(
      'POST',
      '/bulk',
      { addressTypes: drafts.map(addressTypePayload) },
      201,
      (response) => this.expectCount(response, 'createdCount', drafts.length),
    );
  }

  private expectCount(body: unknown, field: string, expected: number): void {
    if (!body || typeof body !== 'object' || Reflect.get(body, field) !== expected)
      throw Error('Unexpected address type batch response');
  }

  private send<T>(
    method: string,
    path: string,
    body: unknown,
    status: number,
    parse: (value: unknown) => T,
  ) {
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
          if (response.status !== status) throw Error('Unexpected address type command status');
          return parse(response.body);
        }),
        catchError((error: unknown) =>
          throwError(() => classifyCommandFailure(error, dispatched, [...addressTypeFields])),
        ),
      );
    });
  }
}
