import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, defer, from, map, switchMap, throwError, timeout } from 'rxjs';
import * as z from 'zod/mini';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { classifyCommandFailure } from '../../../shared/data/public-api';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import { parseStoredFiles, type StoredFile } from '../types/stored-file';

const ids = z.array(z.uuid());

@Injectable({ providedIn: 'root' })
export class FileManagerService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly base = inject(ERP_API_ORIGIN) + '/api/v1/Files/';

  list() {
    return this.http
      .get<unknown>(this.base + 'GetAll', { withCredentials: true })
      .pipe(timeout(10000), map(parseStoredFiles));
  }

  download(row: StoredFile) {
    return this.readBlob('Download/' + encodeURIComponent(row.storedFileName));
  }

  preview(row: StoredFile) {
    return this.readBlob('Stream/' + encodeURIComponent(row.id));
  }

  upload(files: readonly File[]) {
    const body = new FormData();
    for (const file of files) body.append('files', file, file.name);
    return this.send('POST', 'UploadMany', body, 200, (value) => {
      const created = ids.parse(value);
      if (new Set(created).size !== files.length || created.length !== files.length)
        throw Error('Unexpected upload result');
    });
  }

  delete(row: StoredFile) {
    return this.send(
      'DELETE',
      'Delete/' + encodeURIComponent(row.storedFileName),
      null,
      204,
      () => undefined,
    );
  }

  private readBlob(path: string) {
    return this.http
      .get(this.base + path, { withCredentials: true, responseType: 'blob' })
      .pipe(timeout(120000));
  }

  private send(
    method: string,
    path: string,
    body: unknown,
    expected: number,
    parse: (value: unknown) => void,
  ) {
    return defer(() => {
      let dispatched = false;
      return from(this.security.csrf()).pipe(
        switchMap((token) => {
          dispatched = true;
          return this.http.request<unknown>(method, this.base + path, {
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
            observe: 'response',
            body,
          });
        }),
        timeout(120000),
        map((response) => {
          if (response.status !== expected) throw Error('Unexpected file command result');
          parse(response.body);
        }),
        catchError((error: unknown) =>
          throwError(() => classifyCommandFailure(error, dispatched, [])),
        ),
      );
    });
  }
}
