import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ERP_API_ORIGIN } from '../../../../../config/api-origin';
import {
  AuthSession,
  BrowserMutationSecurity,
  type Session,
} from '../../../../../platform/auth/session.public-api';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { RecruitmentPage } from './recruitment-page';
import { recruitmentGrants } from '../../policy.public-api';

describe('RecruitmentPage', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {
          /* stub */
        }
        unobserve(): void {
          /* stub */
        }
        disconnect(): void {
          /* stub */
        }
      },
    );
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener(): void {
        /* stub */
      },
      removeEventListener(): void {
        /* stub */
      },
      addListener(): void {
        /* stub */
      },
      removeListener(): void {
        /* stub */
      },
      dispatchEvent: () => false,
      onchange: null,
    }));
    const session: Session = {
      ...sessionFixture,
      permissions: [
        recruitmentGrants.view,
        recruitmentGrants.createRequisitions,
        recruitmentGrants.createOpenings,
      ],
    };
    await TestBed.configureTestingModule({
      imports: [RecruitmentPage],
      providers: [
        provideAppTheme(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        { provide: BrowserMutationSecurity, useValue: { csrf: async () => 'csrf' } },
        { provide: AuthSession, useValue: { readIdentity: () => session } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    http.verify();
  });

  it('loads dashboard and openings', async () => {
    const fixture = TestBed.createComponent(RecruitmentPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/dashboard/summary'))
      .flush({ activeOpeningsCount: 2, activeApplicationsCount: 5 });
    http
      .expectOne((r) => r.url.endsWith('/recruitment/openings'))
      .flush({
        items: [
          {
            id: 1,
            openingNumber: 'JOB-101',
            jobRequisitionId: 1,
            positionId: 1,
            positionTitleEn: 'Angular Developer',
            positionTitleAr: 'مطور أنجولار',
            branchId: 1,
            branchNameEn: 'Cairo',
            branchNameAr: 'القاهرة',
            departmentId: 1,
            departmentNameEn: 'Eng',
            departmentNameAr: 'الهندسة',
            positionCount: 2,
            hiredCount: 0,
            availablePositions: 2,
            activeApplicationsCount: 3,
            status: 2,
            createdOn: '2026-12-01T00:00:00Z',
          },
        ],
        metaData: { currentPage: 1, pageSize: 50, totalCount: 1, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/recruitment/applications'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 50, totalCount: 0, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/recruitment/requisitions'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 50, totalCount: 0, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/recruitment/offers'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 50, totalCount: 0, totalPages: 1 },
      });
    http.expectOne((r) => r.url.endsWith('/recruitment/settings')).flush({ general: {} });
    http.expectOne((r) => r.url.endsWith('/staffing-request-options')).flush([]);
    http.expectOne((r) => r.url.endsWith('/branches/lookup')).flush([]);
    http.expectOne((r) => r.url.endsWith('/departments/lookup')).flush([]);
    http.expectOne((r) => r.url.endsWith('/positions/lookup')).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('JOB-101');
  });
});
