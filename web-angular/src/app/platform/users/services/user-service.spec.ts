import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { BrowserMutationSecurity } from '../../auth/session.public-api';
import { CommandFailure } from '../../../shared/data/public-api';
import { defaultUserQuery } from '../types/user';
import { userFixture, userPageFixture } from '../user.fixture';
import { userFormMessage, UserService } from './user-service';

const origin = 'https://localhost:7037';
const mutation = {
  firstName: 'Sara',
  lastName: 'Hassan',
  userName: 'sara',
  email: 'sara@example.test',
  roles: ['admin'],
  companyIds: [1],
  defaultCompanyId: 1,
};

describe('User cookie/CSRF transport', () => {
  let service: UserService, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: origin },
        { provide: BrowserMutationSecurity, useValue: { csrf: () => Promise.resolve('token') } },
      ],
    });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('reads one validated page with the management query', async () => {
    const read = firstValueFrom(service.page(defaultUserQuery));
    const request = http.expectOne((req) => req.url === origin + '/api/v1/users/getPage');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.params.get('includeArchived')).toBe('false');
    request.flush(userPageFixture());
    expect((await read).items[0]?.id).toBe('user-1');
  });

  it('creates with 201 and runs lifecycle commands on their existing routes', async () => {
    const create = firstValueFrom(service.create({ ...mutation, password: 'Strong#123' }));
    await Promise.resolve();
    const created = http.expectOne(origin + '/api/v1/users/add');
    expect(created.request.method).toBe('POST');
    expect(created.request.headers.get('X-ERP-XSRF')).toBe('token');
    created.flush(userFixture, { status: 201, statusText: 'Created' });
    expect((await create).id).toBe('user-1');

    const routes: readonly [() => Promise<void>, string, string][] = [
      [
        () => firstValueFrom(service.update('user-1', mutation)),
        'PUT',
        '/api/v1/users/update/user-1',
      ],
      [() => firstValueFrom(service.toggle('user-1')), 'PUT', '/api/v1/users/toggle/user-1'],
      [() => firstValueFrom(service.unlock('user-1')), 'PUT', '/api/v1/users/unlock/user-1'],
      [
        () => firstValueFrom(service.archive('user-1', 'Left')),
        'POST',
        '/api/v1/users/archive/user-1',
      ],
      [() => firstValueFrom(service.restore('user-1')), 'POST', '/api/v1/users/restore/user-1'],
      [
        () => firstValueFrom(service.revokeSessions('user-1')),
        'PUT',
        '/api/v1/auth/revokeRefreshTokenByUserId?userId=user-1',
      ],
    ];
    for (const [run, method, path] of routes) {
      const result = run();
      await Promise.resolve();
      const request = http.expectOne(origin + path);
      expect(request.request.method).toBe(method);
      request.flush(null, { status: 204, statusText: 'No Content' });
      await result;
    }
  });

  it('maps known domain codes onto fields and keeps general ones as the form message', async () => {
    const duplicate = firstValueFrom(service.update('user-1', mutation));
    await Promise.resolve();
    http
      .expectOne(origin + '/api/v1/users/update/user-1')
      .flush(
        { errors: { 'User.DuplicatedEmail': ['Email is already used.'] } },
        { status: 409, statusText: 'Conflict' },
      );
    const failure = await duplicate.catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(CommandFailure);
    expect((failure as CommandFailure).fieldErrors['email']).toBe('Email is already used.');

    const seat = firstValueFrom(service.restore('user-1'));
    await Promise.resolve();
    http
      .expectOne(origin + '/api/v1/users/restore/user-1')
      .flush(
        { errors: { 'Tenant.UserSeatLimitReached': ['The user limit was reached.'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    const limited = (await seat.catch((error: unknown) => error)) as CommandFailure;
    expect(limited.fieldErrors[userFormMessage]).toBe('The user limit was reached.');
    expect(limited.codes).toEqual(['Tenant.UserSeatLimitReached']);
  });
});
