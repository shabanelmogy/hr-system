import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { LedgerSetupService } from './ledger-setup-service';

describe('LedgerSetupService', () => {
  let service: LedgerSetupService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        { provide: BrowserMutationSecurity, useValue: { csrf: async () => 'acc-csrf' } },
      ],
    });
    service = TestBed.inject(LedgerSetupService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches Accounting-owned cost centers from /api/v1/cost-centers', async () => {
    const promise = firstValueFrom(service.costCenters({ pageNumber: 1, pageSize: 10 }));
    const req = http.expectOne((r) => r.url.endsWith('/api/v1/cost-centers'));
    expect(req.request.method).toBe('GET');
    req.flush({
      items: [
        {
          id: 3,
          code: 'CC-100',
          nameEn: 'Operations',
          nameAr: 'العمليات',
          isDeleted: false,
          descriptionEn: null,
          descriptionAr: null,
          parentCostCenterId: null,
          parentNameEn: null,
          parentNameAr: null,
          managerId: null,
        },
      ],
      metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
    });
    expect((await promise).items[0]?.code).toBe('CC-100');
  });

  it('sends CSRF token when opening a fiscal year', async () => {
    const promise = firstValueFrom(service.fiscalYearLifecycle(1, 'open', 'rv1'));
    await Promise.resolve();
    const req = http.expectOne('https://api.example.test/api/v1/fiscal-years/1/open');
    expect(req.request.headers.get('X-ERP-XSRF')).toBe('acc-csrf');
    expect(req.request.body).toEqual({ rowVersion: 'rv1' });
    req.flush({
      id: 1,
      code: 'FY27',
      nameEn: 'FY 2027',
      nameAr: 'سنة 2027',
      startDate: '2027-01-01',
      endDate: '2027-12-31',
      periodFrequency: 1,
      status: 2,
      isCurrent: true,
      isDeleted: false,
      rowVersion: 'rv2',
      periods: [],
    });
    expect((await promise).status).toBe(2);
  });
});
