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
import { accountingGrants } from '../../policy.public-api';
import { CostCentersPage } from './cost-centers-page';

describe('CostCentersPage', () => {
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
      permissions: [accountingGrants.viewCostCenters, accountingGrants.createCostCenters],
    };
    await TestBed.configureTestingModule({
      imports: [CostCentersPage],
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

  it('loads and renders Accounting-owned cost centers in master-detail tree view', async () => {
    const fixture = TestBed.createComponent(CostCentersPage);
    fixture.detectChanges();
    http
      .expectOne(
        (r) => r.url.endsWith('/api/v1/cost-centers') && r.params.get('status') === 'active',
      )
      .flush({
        items: [
          {
            id: 2,
            code: 'CC-OPS',
            nameEn: 'Operations',
            nameAr: 'العمليات',
            isDeleted: false,
            descriptionEn: 'Main ops center',
            descriptionAr: 'مركز العمليات',
            parentCostCenterId: null,
            parentNameEn: null,
            parentNameAr: null,
            managerId: null,
          },
          {
            id: 3,
            code: 'CC-LOG',
            nameEn: 'Logistics',
            nameAr: 'اللوجستيات',
            isDeleted: false,
            descriptionEn: null,
            descriptionAr: null,
            parentCostCenterId: 2,
            parentNameEn: 'Operations',
            parentNameAr: 'العمليات',
            managerId: null,
          },
        ],
        metaData: { currentPage: 1, pageSize: 500, totalCount: 2, totalPages: 1 },
      });
    http.expectOne((r) => r.url.endsWith('/api/v1/cost-centers/lookup')).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('CC-OPS');
    expect(el.textContent).toContain('CC-LOG');

    el.querySelector<HTMLElement>('[data-tree-node-id="2"]')?.click();
    fixture.detectChanges();
    const detail = el.querySelector('[data-testid="cost-center-detail-panel"]');
    expect(detail?.textContent).toContain('CC-OPS');
    expect(detail?.textContent).toContain('Logistics');
  });
});
