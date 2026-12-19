import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { emptyOrgDraft, initialOrgQuery } from '../types/org-structure';
import { OrgStructureService } from './org-structure-service';

describe('OrgStructureService', () => {
  let service: OrgStructureService;
  let http: HttpTestingController;
  const origin = 'https://localhost:7037';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: origin },
        { provide: BrowserMutationSecurity, useValue: { csrf: () => Promise.resolve('org-csrf') } },
      ],
    });
    service = TestBed.inject(OrgStructureService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches pages and Platform branch / Accounting cost-center lookups', async () => {
    const pagePromise = firstValueFrom(service.page('departments', initialOrgQuery));
    const pageReq = http.expectOne(
      (r) => r.url === `${origin}/api/v1/organizational-structure/departments`,
    );
    expect(pageReq.request.method).toBe('GET');
    pageReq.flush({ items: [], metaData: { totalCount: 0, totalPages: 1, hasNext: false } });
    expect((await pagePromise).items).toEqual([]);

    const branches = firstValueFrom(service.branchLookup());
    http
      .expectOne(`${origin}/api/v1/branches/lookup`)
      .flush([{ id: 1, code: 'CAI', nameEn: 'Cairo', nameAr: 'القاهرة' }]);
    expect((await branches).length).toBe(1);

    const centers = firstValueFrom(service.costCenterLookup());
    http
      .expectOne(`${origin}/api/v1/cost-centers/lookup`)
      .flush([{ id: 2, code: 'CC-1', nameEn: 'Operations', nameAr: 'التشغيل' }]);
    expect((await centers).length).toBe(1);
  });

  it('dispatches create and job-description decisions with CSRF', async () => {
    const createPromise = firstValueFrom(
      service.save(
        'departments',
        {
          ...emptyOrgDraft,
          code: 'HR',
          nameEn: 'HR',
          nameAr: 'الموارد البشرية',
          isCentralized: true,
        },
        null,
      ),
    );
    await Promise.resolve();
    const post = http.expectOne(`${origin}/api/v1/organizational-structure/departments`);
    expect(post.request.method).toBe('POST');
    expect(post.request.headers.get('X-ERP-XSRF')).toBe('org-csrf');
    post.flush(
      {
        id: 5,
        resource: 'departments',
        code: 'HR',
        nameEn: 'HR',
        nameAr: 'الموارد البشرية',
        isDeleted: false,
      },
      { status: 201, statusText: 'Created' },
    );
    expect((await createPromise).id).toBe(5);

    const approvePromise = firstValueFrom(service.approveJobDescription(9, '2026-12-01', null));
    await Promise.resolve();
    const approve = http.expectOne(
      `${origin}/api/v1/organizational-structure/job-descriptions/9/approve`,
    );
    expect(approve.request.method).toBe('POST');
    approve.flush({
      id: 9,
      resource: 'job-descriptions',
      code: 'JD-1',
      nameEn: 'Engineer',
      nameAr: 'مهندس',
      isDeleted: false,
      jobDescriptionStatus: 1,
    });
    expect((await approvePromise).jobDescriptionStatus).toBe(1);
  });
});
