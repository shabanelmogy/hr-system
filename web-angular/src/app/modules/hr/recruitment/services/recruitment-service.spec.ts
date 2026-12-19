import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { RecruitmentService } from './recruitment-service';

describe('RecruitmentService', () => {
  let service: RecruitmentService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        { provide: BrowserMutationSecurity, useValue: { csrf: async () => 'rec-csrf' } },
      ],
    });
    service = TestBed.inject(RecruitmentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches dashboard summary and job openings', async () => {
    const dashPromise = firstValueFrom(service.dashboard());
    http
      .expectOne('https://api.example.test/api/v1/recruitment/dashboard/summary')
      .flush({ activeOpeningsCount: 3, activeApplicationsCount: 12, hiredThisMonthCount: 1 });
    const dash = await dashPromise;
    expect(dash.activeOpeningsCount).toBe(3);

    const openingsPromise = firstValueFrom(service.openings(1, 10));
    http
      .expectOne((r) => r.url.endsWith('/api/v1/recruitment/openings'))
      .flush({
        items: [
          {
            id: 5,
            openingNumber: 'OPEN-05',
            jobRequisitionId: 2,
            positionId: 1,
            positionTitleEn: 'Backend Engineer',
            positionTitleAr: 'مهندس خلفي',
            branchId: 1,
            branchNameEn: 'HQ',
            branchNameAr: 'المقر',
            departmentId: 1,
            departmentNameEn: 'IT',
            departmentNameAr: 'تقنية',
            positionCount: 2,
            hiredCount: 0,
            availablePositions: 2,
            activeApplicationsCount: 4,
            status: 2,
            createdOn: '2026-12-01T00:00:00Z',
          },
        ],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
      });
    const openings = await openingsPromise;
    expect(openings.items[0]?.openingNumber).toBe('OPEN-05');
  });

  it('sends CSRF header on offer approval', async () => {
    const promise = firstValueFrom(service.offerAction(9, 'approve'));
    await Promise.resolve();
    const req = http.expectOne('https://api.example.test/api/v1/recruitment/offers/9/approve');
    expect(req.request.headers.get('X-ERP-XSRF')).toBe('rec-csrf');
    req.flush({
      id: 9,
      employmentApplicationId: 4,
      candidateName: 'Sara',
      positionTitleEn: 'Engineer',
      positionTitleAr: 'مهندس',
      offeredSalary: 20000,
      currencyCode: 'EGP',
      payFrequency: 4,
      startDate: '2027-01-01',
      expiryDate: '2027-01-15',
      status: 8,
      createdOn: '2026-12-01T00:00:00Z',
    });
    expect((await promise).status).toBe(8);
  });
});
