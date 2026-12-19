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
import { CompanySettingsPage } from './company-settings-page';

describe('CompanySettingsPage', () => {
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
        accountingGrants.viewAccountingSettings,
        accountingGrants.editAccountingSettings,
        accountingGrants.viewCurrencies,
        accountingGrants.viewBooks,
        accountingGrants.viewAccounts,
      ],
    };

    await TestBed.configureTestingModule({
      imports: [CompanySettingsPage],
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

  it('loads settings, default accounts, summary count, and strict immutable mode', async () => {
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    http
      .expectOne((r) => r.url.endsWith('/api/v1/currencies'))
      .flush({
        items: [
          {
            id: 1,
            currencyCode: 'EGP',
            nameEn: 'Egyptian Pound',
            nameAr: 'جنيه مصري',
            symbol: 'E£',
            isDeleted: false,
            rowVersion: 'rv1',
          },
        ],
        metaData: { currentPage: 1, pageSize: 100, totalCount: 1, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounting-books'))
      .flush([
        {
          id: 2,
          code: 'MAIN',
          nameEn: 'Primary Book',
          nameAr: 'الدفتر الرئيسي',
          isPrimary: true,
          isDeleted: false,
          rowVersion: 'rv1',
        },
      ]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup'))
      .flush([
        {
          id: 10,
          code: '4201',
          nameEn: 'FX Gain',
          nameAr: 'أرباح عملة',
          accountType: 4,
          allowPosting: true,
        },
      ]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounting-settings'))
      .flush({
        id: 1,
        functionalCurrencyId: 1,
        primaryBookId: 2,
        fxGainAccountId: 10,
        fxLossAccountId: null,
        unrealizedFxGainAccountId: null,
        unrealizedFxLossAccountId: null,
        retainedEarningsAccountId: null,
        roundingAccountId: null,
        strictImmutableMode: true,
        createdOn: '2026-12-19T00:00:00Z',
        updatedOn: null,
        rowVersion: 'rv1',
      });

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.draft().functionalCurrencyId).toBe(1);
      expect(fixture.componentInstance.draft().primaryBookId).toBe(2);
      expect(fixture.componentInstance.draft().fxGainAccountId).toBe(10);
      expect(fixture.componentInstance.draft().strictImmutableMode).toBe(true);
      expect(fixture.componentInstance.linkedAccountsCount()).toBe(1);
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('FX Gain');
      expect(text).toContain('1 / 6');
    });
  });

  it('opens in unconfigured mode on 404 settings and tolerates 403 account lookup', async () => {
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    http
      .expectOne((r) => r.url.endsWith('/api/v1/currencies'))
      .flush({
        items: [
          {
            id: 5,
            currencyCode: 'SAR',
            nameEn: 'Saudi Riyal',
            nameAr: 'ريال سعودي',
            symbol: '﷼',
            isDeleted: false,
            rowVersion: 'rv1',
          },
        ],
        metaData: { currentPage: 1, pageSize: 100, totalCount: 1, totalPages: 1 },
      });
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounting-books'))
      .flush([
        {
          id: 7,
          code: 'MAIN',
          nameEn: 'Primary Book',
          nameAr: 'الدفتر الرئيسي',
          isPrimary: true,
          isDeleted: false,
          rowVersion: 'rv1',
        },
      ]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup'))
      .flush({ title: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounting-settings'))
      .flush({ title: 'Not Found' }, { status: 404, statusText: 'Not Found' });

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading()).toBe(false);
      expect(fixture.componentInstance.loadError()).toBe('');
      expect(fixture.componentInstance.unconfigured()).toBe(true);
      expect(fixture.componentInstance.draft().functionalCurrencyId).toBe(5);
      expect(fixture.componentInstance.draft().primaryBookId).toBe(7);
    });
  });

  it('blocks submission and surfaces validation errors when required fields are missing', async () => {
    const fixture = TestBed.createComponent(CompanySettingsPage);
    fixture.detectChanges();

    http
      .expectOne((r) => r.url.endsWith('/api/v1/currencies'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 100, totalCount: 0, totalPages: 0 },
      });
    http.expectOne((r) => r.url.endsWith('/api/v1/accounting-books')).flush([]);
    http.expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup')).flush([]);
    http
      .expectOne((r) => r.url.endsWith('/api/v1/accounting-settings'))
      .flush({ title: 'Not Found' }, { status: 404, statusText: 'Not Found' });

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading()).toBe(false);
    });

    fixture.componentInstance.chooseTab('governance');
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedTab()).toBe('governance');

    const submit = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'erp-form footer button[type="submit"]',
    );
    expect(submit).not.toBeNull();
    submit!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    http.expectNone((r) => r.method === 'PUT' && r.url.endsWith('/api/v1/accounting-settings'));
    expect(fixture.componentInstance.selectedTab()).toBe('core');
    expect(fixture.componentInstance.form.functionalCurrencyId().invalid()).toBe(true);
    expect(fixture.componentInstance.form.primaryBookId().invalid()).toBe(true);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Select a functional currency.');
    expect(text).toContain('Select a primary accounting book.');
  });
});
