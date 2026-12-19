import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ERP_API_ORIGIN } from '../../../../../config/api-origin';
import {
  AuthSession,
  BrowserMutationSecurity,
  type Session,
} from '../../../../../platform/auth/session.public-api';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { FeedbackNotifications } from '../../../../../shared/ui/feedback/notifications.public-api';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { accountingGrants } from '../../policy.public-api';
import { FiscalYearsPage } from './fiscal-years-page';

const sampleRow = {
  id: 1,
  code: 'FY-2027',
  nameEn: 'Fiscal Year 2027',
  nameAr: 'السنة المالية 2027',
  startDate: '2027-01-01',
  endDate: '2027-12-31',
  periodFrequency: 1 as const,
  status: 1 as const,
  isCurrent: false,
  periodsCount: 12,
  isDeleted: false,
  rowVersion: 'rv1',
};

describe('FiscalYearsPage', () => {
  let http: HttpTestingController;
  let sessionSignal: ReturnType<typeof signal<Session>>;
  let notices: {
    success: ReturnType<typeof vi.fn>;
    failure: ReturnType<typeof vi.fn>;
  };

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
    sessionSignal = signal<Session>({
      ...sessionFixture,
      tenantReadOnly: false,
      permissions: [
        accountingGrants.viewFiscalYears,
        accountingGrants.createFiscalYears,
        accountingGrants.editFiscalYears,
        accountingGrants.openFiscalYears,
        accountingGrants.archiveFiscalYears,
        'CrystalReports:View',
      ],
    });
    notices = {
      success: vi.fn(),
      failure: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [FiscalYearsPage],
      providers: [
        provideAppTheme(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: 'https://api.example.test' },
        { provide: BrowserMutationSecurity, useValue: { csrf: async () => 'csrf' } },
        { provide: AuthSession, useValue: { readIdentity: () => sessionSignal() } },
        { provide: FeedbackNotifications, useValue: notices },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('loads and renders fiscal years and forwards searchField/searchOperator', async () => {
    const fixture = TestBed.createComponent(FiscalYearsPage);
    fixture.detectChanges();
    const initial = http.expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'));
    expect(initial.request.params.get('searchField')).toBe('all');
    expect(initial.request.params.get('searchOperator')).toBe('contains');
    initial.flush({
      items: [{ ...sampleRow, status: 2, isCurrent: true }],
      metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('FY-2027');
    expect(text).toContain('12');
    expect(text).not.toContain('fields.nameEn');

    fixture.componentInstance.changeSearch({ field: 'code' });
    fixture.componentInstance.changeSearch({ operator: 'startsWith' });
    fixture.componentInstance.changeSearch({ value: 'FY' });
    fixture.detectChanges();
    const filtered = http.expectOne(
      (r) =>
        r.url.endsWith('/api/v1/fiscal-years') &&
        r.params.get('search') === 'FY' &&
        r.params.get('searchField') === 'code' &&
        r.params.get('searchOperator') === 'startsWith',
    );
    filtered.flush({
      items: [sampleRow],
      metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
    });
    await fixture.whenStable();
  });

  it('exposes Report view when CrystalReports:View and FiscalYears:View are granted', async () => {
    const fixture = TestBed.createComponent(FiscalYearsPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 0, totalPages: 1 },
      });
    await fixture.whenStable();
    expect(fixture.componentInstance.views().map((v) => v.id)).toEqual(['grid', 'cards', 'report']);

    sessionSignal.set({
      ...sessionSignal(),
      permissions: [accountingGrants.viewFiscalYears],
    });
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 0, totalPages: 1 },
      });
    await fixture.whenStable();
    expect(fixture.componentInstance.views().map((v) => v.id)).toEqual(['grid', 'cards']);
  });

  it('hides write and lifecycle actions in tenantReadOnly mode while keeping view', async () => {
    sessionSignal.set({
      ...sessionSignal(),
      tenantReadOnly: true,
    });
    const fixture = TestBed.createComponent(FiscalYearsPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [sampleRow],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
      });
    await fixture.whenStable();

    expect(fixture.componentInstance.canCreate()).toBe(false);
    expect(fixture.componentInstance.actions(sampleRow).map((a) => a.id)).toEqual(['view']);
  });

  it('passes localized status to lifecycleChanged and retries detail fetches after failure', async () => {
    const fixture = TestBed.createComponent(FiscalYearsPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [sampleRow],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
      });
    await fixture.whenStable();

    // Detail error + retry
    const openPromise = fixture.componentInstance.act(sampleRow, 'view');
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years/1'))
      .flush({}, { status: 500, statusText: 'Server Error' });
    await openPromise;
    expect(fixture.componentInstance.detailError()).toBeTruthy();

    fixture.componentInstance.retryDetail();
    const retryReq = http.expectOne((r) => r.url.endsWith('/api/v1/fiscal-years/1'));
    retryReq.flush({ ...sampleRow, periods: [] });
    await fixture.whenStable();
    expect(fixture.componentInstance.detailError()).toBe('');
    expect(fixture.componentInstance.detail()?.code).toBe('FY-2027');

    // Lifecycle toast uses translated status name instead of raw action key.
    await fixture.componentInstance.act(sampleRow, 'open');
    const confirmPromise = fixture.componentInstance.confirm();
    await Promise.resolve();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years/1/open'))
      .flush({ ...sampleRow, status: 2, periods: [] });
    await confirmPromise;
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [{ ...sampleRow, status: 2 }],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
      });
    await fixture.whenStable();

    expect(notices.success).toHaveBeenCalledWith(
      'fiscalYears.messages.lifecycleChanged',
      'accounting',
      { code: 'FY-2027', status: 'Open' },
    );
  });

  it('guides the add dialog through 3 validated steps and previews 12 monthly periods', async () => {
    const fixture = TestBed.createComponent(FiscalYearsPage);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/api/v1/fiscal-years'))
      .flush({
        items: [],
        metaData: { currentPage: 1, pageSize: 10, totalCount: 0, totalPages: 1 },
      });
    await fixture.whenStable();

    fixture.componentInstance.openAdd();
    fixture.detectChanges();

    const editor = fixture.debugElement.children[0]?.nativeElement as HTMLElement;
    expect(editor).toBeTruthy();
    const editorComponent = fixture.debugElement.query((de) => de.name === 'erp-fiscal-year-editor')
      .componentInstance as {
      code: { set: (v: string) => void };
      nameEn: { set: (v: string) => void };
      nameAr: { set: (v: string) => void };
      onStartDateChange: (v: string) => void;
      endDate: () => string;
      previewPeriods: () => readonly { code: string }[];
      steps: () => readonly { id: string; label: string }[];
      activeStep: () => string;
      nextStep: () => void;
      previousStep: () => void;
      save: () => void;
    };
    expect(editorComponent.steps()).toHaveLength(3);
    expect(editorComponent.activeStep()).toBe('identity');

    // Cannot advance past step 1 with empty required identity fields.
    editorComponent.nextStep();
    fixture.detectChanges();
    expect(editorComponent.activeStep()).toBe('identity');

    editorComponent.code.set('FY2027');
    editorComponent.nameEn.set('Fiscal Year 2027');
    editorComponent.nameAr.set('السنة المالية 2027');
    editorComponent.nextStep();
    fixture.detectChanges();
    expect(editorComponent.activeStep()).toBe('schedule');

    editorComponent.onStartDateChange('2027-01-01');
    fixture.detectChanges();

    expect(editorComponent.endDate()).toBe('2027-12-31');
    expect(editorComponent.previewPeriods()).toHaveLength(12);
    expect(editorComponent.previewPeriods()[0]?.code).toBe('FY2027-P01');
    expect(editorComponent.previewPeriods()[11]?.code).toBe('FY2027-P12');
    expect(editorComponent.steps()[2]?.label).toContain('(12)');

    editorComponent.nextStep();
    fixture.detectChanges();
    expect(editorComponent.activeStep()).toBe('periods');

    editorComponent.previousStep();
    fixture.detectChanges();
    expect(editorComponent.activeStep()).toBe('schedule');
  });
});
