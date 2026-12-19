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
import { WorkforcePlansPage } from './workforce-plans-page';
import { workforceGrants } from '../../policy.public-api';

describe('WorkforcePlansPage', () => {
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
        workforceGrants.viewPlans,
        workforceGrants.createPlans,
        workforceGrants.editPlans,
        workforceGrants.archivePlans,
        workforceGrants.restorePlans,
        workforceGrants.approvePlans,
      ],
    };
    await TestBed.configureTestingModule({
      imports: [WorkforcePlansPage],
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

  it('loads and renders workforce plans', async () => {
    const fixture = TestBed.createComponent(WorkforcePlansPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/workforce-planning/plans'))
      .flush({
        items: [
          {
            id: 1,
            planSeriesId: 'ps-1',
            planCode: 'WP-2027-01',
            fiscalYearId: 1,
            revisionNumber: 1,
            titleEn: 'FY27 Hiring Plan',
            titleAr: 'خطة تعيين 2027',
            status: 1,
            linesCount: 1,
            newHireSlots: 3,
            replacementSlots: 1,
            plannedHiringSlots: 4,
            isEffective: false,
            isDeleted: false,
            createdOn: '2026-12-01T00:00:00Z',
            updatedOn: null,
            rowVersion: 'rv1',
          },
        ],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
      });
    http.expectOne((r) => r.url.endsWith('/api/v1/fiscal-years/lookup')).flush([]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/organizational-structure/positions/lookup'))
      .flush([]);
    http.expectOne((r) => r.url.endsWith('/api/v1/branches/lookup')).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('WP-2027-01');
  });
});
