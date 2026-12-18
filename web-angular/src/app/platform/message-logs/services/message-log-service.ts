import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, map, timeout } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import {
  messageLogId,
  parseMessageDetail,
  parseMessagePage,
  type MessageCriteria,
} from '../types/message-log';

const spreadsheetMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

@Injectable({ providedIn: 'root' })
export class MessageLogService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(ERP_API_ORIGIN) + '/api/v1/message-logs';

  list(criteria: MessageCriteria) {
    return this.http
      .get<unknown>(this.endpoint, { params: { ...criteria }, withCredentials: true })
      .pipe(
        timeout(10000),
        map((body) => parseMessagePage(body, criteria)),
      );
  }

  detail(id: string) {
    return defer(() => {
      const key = messageLogId.parse(id);
      return this.http
        .get<unknown>(this.endpoint + '/' + encodeURIComponent(key), { withCredentials: true })
        .pipe(
          timeout(10000),
          map((body) => parseMessageDetail(body, key)),
        );
    });
  }

  export(criteria: MessageCriteria) {
    return this.http
      .get(this.endpoint + '/export', {
        params: { ...criteria },
        withCredentials: true,
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(
        timeout(30000),
        map(({ body, headers }) => {
          if (
            !body?.size ||
            headers.get('Content-Type')?.split(';')[0]?.toLowerCase() !== spreadsheetMime
          )
            throw Error('Invalid message log spreadsheet');
          return body;
        }),
      );
  }
}
