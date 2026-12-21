import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AccountMappingEditor } from '../../components/account-mapping-editor/account-mapping-editor';
import { PostingProfileEditor } from '../../components/posting-profile-editor/posting-profile-editor';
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
import { AccountDeterminationPage } from './account-determination-page';

const booksFixture = [
  {
    id: 1,
    code: 'MAIN',
    nameEn: 'Primary Book',
    nameAr: 'الدفتر الرئيسي',
    isPrimary: true,
    isDeleted: false,
    rowVersion: 'rv-b1',
  },
];

const accountsFixture = [
  {
    id: 101,
    code: '110101',
    nameEn: 'Main Cash',
    nameAr: 'الخزينة الرئيسية',
    accountType: 1,
    allowPosting: true,
  },
  {
    id: 102,
    code: '110102',
    nameEn: 'Bank Current Account',
    nameAr: 'الحساب البنكي الجاري',
    accountType: 1,
    allowPosting: true,
  },
  {
    id: 100,
    code: '1101',
    nameEn: 'Cash and Equivalents',
    nameAr: 'النقدية وما في حكمها',
    accountType: 1,
    allowPosting: false,
  },
];

const mappingFixture = {
  id: 10,
  bookId: 1,
  purposeCode: 'CASH',
  sourceType: 1 as const,
  sourceReferenceId: null,
  accountId: 101,
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  rowVersion: 'rv-m1',
};

const profileFixture = {
  id: 20,
  bookId: 1,
  code: 'PP-CASH-01',
  nameEn: 'Default Cash Profile',
  nameAr: 'ملف النقدية الافتراضي',
  purposeCode: 'CASH',
  contextType: 1 as const,
  contextReferenceId: null,
  accountId: 102,
  priority: 10,
  version: 1,
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  rowVersion: 'rv-p1',
};

describe('AccountDeterminationPage', () => {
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
        accountingGrants.viewAccountMappings,
        accountingGrants.createAccountMappings,
        accountingGrants.editAccountMappings,
        accountingGrants.viewPostingProfiles,
        accountingGrants.createPostingProfiles,
        accountingGrants.editPostingProfiles,
        accountingGrants.resolvePostingProfiles,
        accountingGrants.viewBooks,
        accountingGrants.viewAccounts,
      ],
    });
    notices = {
      success: vi.fn(),
      failure: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [AccountDeterminationPage],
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

  function flushInitialLoad(): void {
    http.expectOne((r) => r.url.endsWith('/api/v1/accounting-books')).flush(booksFixture);
    http.expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup')).flush(accountsFixture);
    http.expectOne((r) => r.url.endsWith('/api/v1/account-mappings')).flush([mappingFixture]);
    http.expectOne((r) => r.url.endsWith('/api/v1/posting-profiles')).flush([profileFixture]);
  }

  it('loads mappings, profiles, books, and posting accounts cleanly', async () => {
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    flushInitialLoad();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.tabs().map((t) => t.id)).toEqual(['mappings', 'profiles']);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('CASH');
    expect(text).toContain('110101');
    expect(text).toContain('MAIN');
  });

  it('creates and updates mappings and reloads on 409 conflict', async () => {
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    flushInitialLoad();
    await fixture.whenStable();

    const savePromise = fixture.componentInstance.saveMapping({
      bookId: 1,
      purposeCode: 'BANK',
      sourceType: 1 as const,
      sourceReferenceId: null,
      accountId: 102,
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    });
    await Promise.resolve();
    const createReq = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/api/v1/account-mappings'),
    );
    expect(createReq.request.headers.get('X-ERP-XSRF')).toBe('csrf');
    createReq.flush({ ...mappingFixture, id: 11, purposeCode: 'BANK', accountId: 102 });
    await Promise.resolve();
    flushInitialLoad();
    await savePromise;
    expect(notices.success).toHaveBeenCalled();

    // Update conflict (409) reloads server state
    fixture.componentInstance.actMapping(mappingFixture, 'edit');
    const conflictPromise = fixture.componentInstance.saveMapping({
      bookId: 1,
      purposeCode: 'CASH',
      sourceType: 1 as const,
      sourceReferenceId: null,
      accountId: 102,
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
      rowVersion: 'rv-stale',
    });
    await Promise.resolve();
    http
      .expectOne((r) => r.method === 'PUT' && r.url.endsWith('/api/v1/account-mappings/10'))
      .flush({ title: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    await Promise.resolve();
    flushInitialLoad();
    await conflictPromise;
    expect(notices.failure).toHaveBeenCalled();
    expect(fixture.componentInstance.mappingEditorMode()).toBeNull();
  });

  it('creates posting profiles and runs read-only resolution preview diagnostics', async () => {
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    flushInitialLoad();
    await fixture.whenStable();

    const previewPromise = fixture.componentInstance.runPreview({
      bookId: 1,
      purposeCode: 'CASH',
      onDate: '2026-06-01',
      contextReferenceId: null,
    });
    await Promise.resolve();
    const previewReq = http.expectOne(
      (r) => r.method === 'POST' && r.url.endsWith('/api/v1/posting-profiles/resolve-preview'),
    );
    previewReq.flush({
      status: 3,
      accountId: null,
      candidates: [
        { ruleId: 10, ruleType: 'PostingProfile', accountId: 101, specificity: 1, priority: 0 },
        { ruleId: 20, ruleType: 'PostingProfile', accountId: 102, specificity: 1, priority: 0 },
      ],
    });
    await previewPromise;
    expect(fixture.componentInstance.previewResult()?.status).toBe(3);
    expect(fixture.componentInstance.previewResult()?.candidates).toHaveLength(2);
  });

  it('blocks stale summary accounts in both editors without submitting', async () => {
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    flushInitialLoad();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.actMapping({ ...mappingFixture, accountId: 100 }, 'edit');
    fixture.detectChanges();
    const mapping = fixture.debugElement
      .query(By.directive(AccountMappingEditor))
      .injector.get(AccountMappingEditor);
    mapping.save();
    expect(mapping.accountErrors()[0]?.kind).toBe('notPostable');
    page.closeMappingEditor();
    page.actProfile({ ...profileFixture, accountId: 100 }, 'edit');
    fixture.detectChanges();
    const profile = fixture.debugElement
      .query(By.directive(PostingProfileEditor))
      .injector.get(PostingProfileEditor);
    profile.save();
    expect(profile.accountErrors()[0]?.kind).toBe('notPostable');
    expect(page.pending()).toBe(false);
  });

  it('keeps a rejected edit open and replaces invalid preview results with localized feedback', async () => {
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    flushInitialLoad();
    await fixture.whenStable();
    const page = fixture.componentInstance;
    page.actMapping(mappingFixture, 'edit');
    const save = page.saveMapping(mappingFixture);
    await Promise.resolve();
    http
      .expectOne((r) => r.method === 'PUT')
      .flush(
        { errors: { 'Accounting.AccountMapping.Overlap': ['validation'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    await save;
    expect(page.mappingEditorMode()).toBe('edit');
    expect(page.mappingError()).toContain('overlaps');
    page.previewResult.set({ status: 1, accountId: 101, candidates: [] });
    const preview = page.runPreview({
      bookId: 1,
      purposeCode: 'CASH',
      onDate: '2026-01-01',
      contextReferenceId: null,
    });
    await Promise.resolve();
    http
      .expectOne((r) => r.url.endsWith('/resolve-preview'))
      .flush(
        { errors: { 'Accounting.Account.NotPostable': ['validation'] } },
        { status: 400, statusText: 'Bad Request' },
      );
    await preview;
    expect(page.previewResult()).toBeNull();
    expect(page.previewError()).toContain('posting account');
  });

  it('enforces tenantReadOnly and granular tab permissions', async () => {
    sessionSignal.set({
      ...sessionSignal(),
      tenantReadOnly: true,
      permissions: [accountingGrants.viewPostingProfiles],
    });
    const fixture = TestBed.createComponent(AccountDeterminationPage);
    fixture.detectChanges();
    http.expectOne((r) => r.url.endsWith('/api/v1/accounting-books')).flush(booksFixture);
    http.expectOne((r) => r.url.endsWith('/api/v1/accounts/lookup')).flush(accountsFixture);
    http.expectOne((r) => r.url.endsWith('/api/v1/posting-profiles')).flush([profileFixture]);
    await fixture.whenStable();

    expect(fixture.componentInstance.tabs().map((t) => t.id)).toEqual(['profiles']);
    expect(fixture.componentInstance.activeTab()).toBe('profiles');
    expect(fixture.componentInstance.canCreateProfiles()).toBe(false);
    expect(fixture.componentInstance.canResolve()).toBe(false);
    expect(fixture.componentInstance.profileActions().map((a) => a.id)).toEqual(['view']);
  });
});
