import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { emptyDeviceDraft, initialDeviceQuery } from '../types/attendance-device';
import { AttendanceDeviceService } from './attendance-device-service';

describe('AttendanceDeviceService', () => {
  let service: AttendanceDeviceService;
  let http: HttpTestingController;
  const origin = 'https://localhost:7037';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: origin },
        { provide: BrowserMutationSecurity, useValue: { csrf: () => Promise.resolve('att-csrf') } },
      ],
    });
    service = TestBed.inject(AttendanceDeviceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists devices and raw data endpoints cleanly', async () => {
    const devices = firstValueFrom(service.devices(initialDeviceQuery));
    http
      .expectOne((r) => r.url === `${origin}/api/v1/attendance-devices`)
      .flush({ items: [], metaData: { totalCount: 0, totalPages: 1, hasNext: false } });
    expect((await devices).items).toEqual([]);

    const runs = firstValueFrom(service.pullRuns({ pageNumber: 1, pageSize: 10 }));
    http
      .expectOne((r) => r.url === `${origin}/api/v1/device-pull-runs`)
      .flush({ items: [], metaData: { totalCount: 0, totalPages: 1, hasNext: false } });
    expect((await runs).items).toEqual([]);
  });

  it('sends create and pull commands with CSRF', async () => {
    const created = firstValueFrom(
      service.createDevice({
        ...emptyDeviceDraft,
        name: 'Gate 1',
        host: '192.168.1.10',
      }),
    );
    await Promise.resolve();
    const post = http.expectOne(`${origin}/api/v1/attendance-devices`);
    expect(post.request.method).toBe('POST');
    expect(post.request.headers.get('X-ERP-XSRF')).toBe('att-csrf');
    post.flush(
      {
        id: 3,
        name: 'Gate 1',
        providerId: 'zkteco-com',
        host: '192.168.1.10',
        port: 4370,
        timeZoneId: 'UTC',
        enabled: true,
        hasCredentials: false,
        rowVersion: 'rv1',
      },
      { status: 201, statusText: 'Created' },
    );
    expect((await created).id).toBe(3);

    const pull = firstValueFrom(service.pullUsers(3));
    await Promise.resolve();
    const pullReq = http.expectOne(`${origin}/api/v1/attendance-devices/3/pull-users`);
    expect(pullReq.request.method).toBe('POST');
    pullReq.flush({}, { status: 202, statusText: 'Accepted' });
    await pull;
  });
});
