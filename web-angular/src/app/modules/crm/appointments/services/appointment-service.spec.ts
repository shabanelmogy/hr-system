import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { AppointmentService } from './appointment-service';

describe('AppointmentService', () => {
  let service: AppointmentService;
  let http: HttpTestingController;
  const base = 'https://localhost:7037/api/v1/Appointments';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://localhost:7037' },
        { provide: BrowserMutationSecurity, useValue: { csrf: () => Promise.resolve('csrf-tok') } },
      ],
    });
    service = TestBed.inject(AppointmentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists appointments within the requested range', async () => {
    const pending = firstValueFrom(
      service.list({ start: '2026-12-01T00:00:00.000Z', end: '2026-12-31T23:59:59.999Z' }),
    );
    const req = http.expectOne((r) => r.url === base + '/GetAll');
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.params.get('rangeStart')).toBe('2026-12-01T00:00:00.000Z');
    req.flush([
      {
        id: 1,
        text: 'Client sync',
        start: '2026-12-10T09:00:00.000Z',
        end: '2026-12-10T10:00:00.000Z',
        isAllDay: false,
      },
    ]);
    expect((await pending).length).toBe(1);
  });

  it('sends create, update, and delete with CSRF token', async () => {
    const draft = {
      text: 'Kickoff',
      isAllDay: false,
      startDate: '2026-12-10',
      startTime: '09:00',
      endDate: '2026-12-10',
      endTime: '10:00',
    };
    const created = firstValueFrom(service.create(draft));
    await Promise.resolve();
    const post = http.expectOne(base + '/Add');
    expect(post.request.method).toBe('POST');
    expect(post.request.headers.get('X-ERP-XSRF')).toBe('csrf-tok');
    post.flush({
      id: 7,
      text: 'Kickoff',
      start: '2026-12-10T09:00:00.000Z',
      end: '2026-12-10T10:00:00.000Z',
      isAllDay: false,
    });
    expect((await created).id).toBe(7);

    const updated = firstValueFrom(service.update(7, { ...draft, text: 'Kickoff Updated' }));
    await Promise.resolve();
    const put = http.expectOne(base + '/Update');
    expect(put.request.method).toBe('PUT');
    expect((put.request.body as { id: number }).id).toBe(7);
    put.flush({
      id: 7,
      text: 'Kickoff Updated',
      start: '2026-12-10T09:00:00.000Z',
      end: '2026-12-10T10:00:00.000Z',
      isAllDay: false,
    });
    expect((await updated).text).toBe('Kickoff Updated');

    const removed = firstValueFrom(service.delete(7));
    await Promise.resolve();
    const del = http.expectOne(base + '/Delete?id=7');
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    await removed;
  });
});
