import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { WorkforcePlanningService } from './workforce-planning-service';

describe('WorkforcePlanningService', () => {
  let service: WorkforcePlanningService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        {
          provide: BrowserMutationSecurity,
          useValue: { csrf: async () => 'csrf-token' },
        },
      ],
    });
    service = TestBed.inject(WorkforcePlanningService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches paginated workforce plans and parses metadata', async () => {
    const promise = firstValueFrom(
      service.planPage({
        pageNumber: 1,
        pageSize: 10,
        sortBy: 'createdOn',
        sortDirection: 'desc',
        recordStatus: 'active',
      }),
    );
    const req = http.expectOne((r) => r.url.endsWith('/api/v1/workforce-planning/plans'));
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('recordStatus')).toBe('active');
    req.flush({
      items: [
        {
          id: 7,
          planSeriesId: 's-7',
          planCode: 'WP-2027',
          fiscalYearId: 1,
          revisionNumber: 1,
          titleEn: 'FY27 Plan',
          titleAr: 'خطة 2027',
          status: 1,
          linesCount: 1,
          newHireSlots: 2,
          replacementSlots: 1,
          plannedHiringSlots: 3,
          isEffective: false,
          isDeleted: false,
          createdOn: '2026-12-01T00:00:00Z',
          updatedOn: null,
          rowVersion: 'rv1',
        },
      ],
      metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
    });
    const page = await promise;
    expect(page.items[0]?.planCode).toBe('WP-2027');
    expect(page.metaData.totalCount).toBe(1);
  });

  it('sends CSRF token on workforce plan approval', async () => {
    const promise = firstValueFrom(service.planAction(7, 'approve', 'rv1'));
    await Promise.resolve();
    const req = http.expectOne(
      'https://api.example.test/api/v1/workforce-planning/plans/7/approve',
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('X-ERP-XSRF')).toBe('csrf-token');
    expect(req.request.body).toEqual({ rowVersion: 'rv1' });
    req.flush({
      id: 7,
      planSeriesId: 's-7',
      planCode: 'WP-2027',
      fiscalYearId: 1,
      revisionNumber: 1,
      titleEn: 'FY27 Plan',
      titleAr: 'خطة 2027',
      status: 4,
      description: null,
      decisionReason: null,
      isDeleted: false,
      createdOn: '2026-12-01T00:00:00Z',
      updatedOn: null,
      rowVersion: 'rv2',
      lines: [],
    });
    const detail = await promise;
    expect(detail.status).toBe(4);
  });
});
