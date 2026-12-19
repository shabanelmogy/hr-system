import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { sessionFixture } from '../auth.fixture';
import { BrowserAuthService } from './browser-auth-service';

describe('Browser authentication transport', () => {
  let service: BrowserAuthService;
  let http: HttpTestingController;
  const base = 'https://localhost:7037/api/v1/browser-auth/';
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://localhost:7037' },
      ],
    });
    service = TestBed.inject(BrowserAuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
  });

  it('mints dedicated realtime tokens with Cookie credentials on every request and validates the exact body', async () => {
    for (const token of ['first-fixture', 'second-fixture']) {
      const pending = service.realtimeToken();
      const request = http.expectOne(base + 'realtime-token');
      expect(request.request.method).toBe('GET');
      expect(request.request.withCredentials).toBe(true);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({ token });
      expect(await pending).toBe(token);
    }
    const pending = service.realtimeToken(),
      assertion = expect(pending).rejects.toThrow();
    http.expectOne(base + 'realtime-token').flush({ token: 'fixture', accessToken: 'unexpected' });
    await assertion;
  });

  it('deduplicates CSRF minting and sends credentials only to the exact API with Cookies', async () => {
    const first = service.csrf();
    const second = service.csrf();
    const csrf = http.expectOne(base + 'csrf');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush({ requestToken: 'fixture-csrf' });
    await Promise.all([first, second]);
    const pending = service.login({ userName: 'fixture', password: 'synthetic' });
    await Promise.resolve();
    const login = http.expectOne(base + 'login');
    expect(login.request.withCredentials).toBe(true);
    expect(login.request.headers.get('X-ERP-XSRF')).toBe('fixture-csrf');
    expect(login.request.body).toEqual({ userName: 'fixture', password: 'synthetic' });
    login.flush({ isAuthenticated: true, user: sessionFixture });
    expect((await pending).isAuthenticated).toBe(true);
  });

  it('renews the in-memory request token after an identity boundary', async () => {
    const initial = service.csrf();
    http.expectOne(base + 'csrf').flush({ requestToken: 'anonymous' });
    await initial;
    service.resetCsrf();
    const bound = service.csrf();
    http.expectOne(base + 'csrf').flush({ requestToken: 'identity-bound' });
    expect(await bound).toBe('identity-bound');
  });

  it('switches company once with Cookie credentials and CSRF, accepting only a sanitized session', async () => {
    const csrf = service.csrf();
    http.expectOne(base + 'csrf').flush({ requestToken: 'scoped-csrf' });
    await csrf;
    const pending = service.switchCompany(2);
    await Promise.resolve();
    const request = http.expectOne(base + 'switch-company');
    expect(request.request.body).toEqual({ companyId: 2 });
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-ERP-XSRF')).toBe('scoped-csrf');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ isAuthenticated: true, user: { ...sessionFixture, companyId: 2 } });
    expect((await pending).companyId).toBe(2);
  });

  it('rejects a bearer response instead of accepting or persisting its tokens', async () => {
    const pending = service.session();
    const assertion = expect(pending).rejects.toThrow();
    http
      .expectOne(base + 'session')
      .flush({ isAuthenticated: true, user: sessionFixture, accessToken: 'untrusted' });
    await assertion;
  });

  it('keeps the anonymous password request on the existing API contract without session credentials', async () => {
    const pending = service.requestPasswordReset('fixture@example.test');
    const request = http.expectOne('https://localhost:7037/api/v1/auth/forgetPassword');
    expect(request.request.withCredentials).toBe(false);
    expect(request.request.body).toEqual({ email: 'fixture@example.test' });
    request.flush(null);
    await pending;
  });

  it('dispatches anonymous public auth flows to their exact existing endpoints', async () => {
    const invitation = service.acceptInvitation({
      invitationId: '11111111-1111-1111-1111-111111111111',
      token: 'tok',
      password: 'Password!1',
    });
    const invReq = http.expectOne('https://localhost:7037/api/v1/account-invitations/accept');
    expect(invReq.request.method).toBe('POST');
    expect(invReq.request.withCredentials).toBe(false);
    invReq.flush(null);
    await invitation;

    const reset = service.resetPassword({
      email: 'fixture@example.test',
      code: 'reset-code',
      newPassword: 'Password!1',
    });
    const resetReq = http.expectOne('https://localhost:7037/api/v1/auth/resetPassword');
    expect(resetReq.request.method).toBe('POST');
    resetReq.flush(null);
    await reset;

    const confirm = service.confirmEmail({ userId: 'u-1', code: 'confirm-code' });
    const confirmReq = http.expectOne('https://localhost:7037/api/v1/auth/confirmEmail');
    expect(confirmReq.request.method).toBe('POST');
    confirmReq.flush(null);
    await confirm;

    const resend = service.resendEmailConfirmation('fixture@example.test');
    const resendReq = http.expectOne('https://localhost:7037/api/v1/auth/resendConfirmationEmail');
    expect(resendReq.request.method).toBe('POST');
    expect(resendReq.request.headers.get('ReturnUrl')).toBe('emailConfirmed');
    expect(resendReq.request.body).toEqual({ email: 'fixture@example.test' });
    resendReq.flush(null);
    await resend;

    const register = service.register({
      firstName: 'Ada',
      lastName: 'Lovelace',
      userName: 'adalovelace',
      email: 'ada@example.test',
      password: 'Password!1',
      profilePicture: null,
    });
    const regReq = http.expectOne('https://localhost:7037/api/v1/auth/register');
    expect(regReq.request.method).toBe('POST');
    regReq.flush(null);
    await register;
  });

  it('rejects an insecure or path-bearing API origin', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: ERP_API_ORIGIN, useValue: 'https://localhost:7037/path' },
      ],
    });
    expect(() => TestBed.inject(BrowserAuthService)).toThrow('exact HTTPS');
  });
});
