import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ERP_API_ORIGIN } from '../../../../../config/api-origin';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import {
  AuthSession,
  BrowserMutationSecurity,
  type Session,
} from '../../../../../platform/auth/session.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { accountingGrants } from '../../policy.public-api';
import { AccountsPage } from './accounts-page';

describe('AccountsPage', () => {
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
        accountingGrants.viewAccounts,
        accountingGrants.createAccounts,
        accountingGrants.editAccounts,
        accountingGrants.archiveAccounts,
        accountingGrants.restoreAccounts,
      ],
    };

    await TestBed.configureTestingModule({
      imports: [AccountsPage],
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

  it('loads hierarchical accounts tree and renders flexible nodes without hierarchy levels', async () => {
    const fixture = TestBed.createComponent(AccountsPage);
    fixture.detectChanges();

    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 25, totalCount: 0, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts/tree'))
      .flush([
        {
          id: 1,
          code: '1',
          nameEn: 'Assets',
          nameAr: 'الأصول',
          accountType: 1,
          allowPosting: false,
          children: [
            {
              id: 2,
              code: '11',
              nameEn: 'Current Assets',
              nameAr: 'الأصول المتداولة',
              accountType: 1,
              allowPosting: true,
              children: [],
            },
          ],
        },
      ]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup'))
      .flush([
        {
          id: 1,
          code: '1',
          nameEn: 'Assets',
          nameAr: 'الأصول',
          accountType: 1,
          allowPosting: false,
        },
      ]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/currencies'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 100, totalCount: 0, totalPages: 1 },
      });

    await vi.waitFor(() => {
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Assets');
      expect(text).toContain('Current Assets');
      expect(text).toContain('11');
    });

    const nodeRow = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '[data-tree-node-id="2"]',
    );
    expect(nodeRow).not.toBeNull();
    nodeRow?.click();
    fixture.detectChanges();

    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts/2'))
      .flush({
        id: 2,
        code: '11',
        nameEn: 'Current Assets',
        nameAr: 'الأصول المتداولة',
        accountType: 1,
        accountHierarchyLevelId: null,
        parentAccountId: 1,
        allowPosting: true,
        manualPostingPolicy: 1,
        currencyPolicy: 1,
        specificCurrencyId: null,
        isDeleted: false,
        createdOn: '2026-12-19T00:00:00Z',
        updatedOn: null,
        rowVersion: 'rv1',
      });

    await vi.waitFor(() => {
      fixture.detectChanges();
      const panel = (fixture.nativeElement as HTMLElement).querySelector(
        '[data-testid="account-detail-panel"]',
      );
      expect(panel?.textContent).toContain('Current Assets');
      expect(panel?.textContent).toContain('11');
    });
  });
});
