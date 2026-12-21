import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NEVER, of, throwError } from 'rxjs';
import { provideAppTheme } from '../../../../../../theme/public-api';
import { sessionFixture } from '../../../../../platform/auth/auth.fixture';
import { AuthSession } from '../../../../../platform/auth/session.public-api';
import { LocalizationRuntime } from '../../../../../platform/localization/public-api';
import { validatePdfDocument } from '../../../../../shared/data/public-api';
import { TenantReportService, type TenantReport } from '../../services/tenant-report-service';
import { TenantReportView } from './tenant-report-view';

describe('Tenant report catalog feedback', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  async function setupReport() {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const report: TenantReport = {
      id: '6c5f9190-1bc9-49a2-963c-100000000001',
      entityKey: 'fiscalyears',
      displayName: 'Fiscal Years',
      summarySubject: 'Fiscal Years and Periods',
      summaryTitle: 'السنوات والفترات المالية',
      isPublished: true,
      isArchived: false,
      canDownloadSource: true,
      canUploadVersion: true,
    };
    const identity = signal({
      ...sessionFixture,
      permissions: ['CrystalReports:View', 'FiscalYears:View'],
    });
    const catalog = vi.fn(() => of([report]));
    const render = vi
      .fn<TenantReportService['render']>()
      .mockReturnValue(throwError(() => new Error('render unavailable')));
    TestBed.configureTestingModule({
      imports: [TenantReportView],
      providers: [
        provideAppTheme(),
        { provide: AuthSession, useValue: { readIdentity: identity } },
        { provide: TenantReportService, useValue: { catalog, render } },
      ],
    });
    await TestBed.inject(LocalizationRuntime).loadNamespace('core');
    const fixture = TestBed.createComponent(TenantReportView);
    fixture.componentRef.setInput('entity', 'fiscalyears');
    fixture.componentRef.setInput('filters', [
      { key: 'Code', label: 'Code' },
      { key: 'NameEn', label: 'English name' },
    ]);
    fixture.componentRef.setInput('catalogError', 'Catalog failure');
    fixture.componentRef.setInput('unavailable', 'No published report');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, identity, catalog, render, report };
  }

  it('uses the common sidebar and retries the applied criteria before clearing them', async () => {
    const { fixture, host, catalog, render, report } = await setupReport();
    const form = host.querySelector<HTMLFormElement>(
      'aside erp-report-criteria erp-form form.sidebar-form',
    );
    if (!form) throw new Error('Expected the shared report sidebar');
    expect(
      Array.from(form.querySelectorAll('.form-content > *'), (node) => node.localName),
    ).toEqual(['erp-reference-field', 'erp-text-field', 'erp-text-field']);
    expect(host.querySelector('erp-content-tabs')).not.toBeNull();
    expect(host.querySelector('[data-testid=download-source]')).not.toBeNull();
    expect(host.querySelector('[data-testid=upload-source]')).not.toBeNull();
    expect(form.querySelector('erp-reference-field[data-testid="report"]')).not.toBeNull();
    expect(form.querySelector('button[type=submit] erp-icon')).not.toBeNull();
    const code = form.querySelector('input');
    if (!code) throw new Error('Missing code input');
    code.value = '  FY26 ';
    code.dispatchEvent(new Event('input', { bubbles: true }));
    form.requestSubmit();
    await fixture.whenStable();
    expect(render).toHaveBeenLastCalledWith(report, expect.any(String), { Code: 'FY26' });
    expect(render).toHaveBeenCalledTimes(2);
    host.querySelector<HTMLButtonElement>('.document erp-feedback-state button')?.click();
    await fixture.whenStable();
    expect(catalog).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenCalledTimes(3);
    expect(render).toHaveBeenLastCalledWith(report, expect.any(String), { Code: 'FY26' });
    render.mockReturnValue(NEVER);
    form.querySelector<HTMLButtonElement>('[data-testid=reset] button')?.click();
    await fixture.whenStable();
    expect(code.value).toBe('');
    expect(render).toHaveBeenLastCalledWith(report, expect.any(String), {});
    expect(form.getAttribute('aria-busy')).toBe('true');
    expect(form.querySelectorAll('footer button:disabled')).toHaveLength(2);
  });

  it('preserves the draft across display changes and clears it on company change', async () => {
    const { fixture, host, identity, catalog, render } = await setupReport();
    const criteria = fixture.componentInstance.criteria;
    criteria().value.set({ Code: 'FY26', NameEn: '' });
    fixture.componentRef.setInput('showFilterBar', false);
    await fixture.whenStable();
    expect(host.querySelector('aside')).toBeNull();
    fixture.componentRef.setInput('filters', [
      { key: 'Code', label: 'الكود' },
      { key: 'NameEn', label: 'الاسم الإنجليزي' },
    ]);
    fixture.componentRef.setInput('showFilterBar', true);
    await fixture.whenStable();
    expect(host.querySelector('aside erp-text-field input')).toHaveProperty('value', 'FY26');
    expect(render).toHaveBeenCalledTimes(1);
    identity.update((actor) => ({ ...actor, companyId: 2 }));
    await fixture.whenStable();
    expect(criteria().value()).toEqual({ Code: '', NameEn: '' });
    expect(catalog).toHaveBeenCalledTimes(2);
  });

  it('matches Countries Options with shared PDF actions and keeps them reachable when Criteria is hidden', async () => {
    vi.stubGlobal('navigator', { pdfViewerEnabled: true, userAgent: 'fixture' });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = vi.fn(() => 'blob:https://fixture.test/report');
        static override revokeObjectURL = vi.fn();
      },
    );
    const pdf = await validatePdfDocument(new Blob(['%PDF-fixture'], { type: 'application/pdf' }));
    const report: TenantReport = {
      id: '6c5f9190-1bc9-49a2-963c-100000000001',
      entityKey: 'fiscalyears',
      displayName: 'Fiscal Years',
      summarySubject: 'Fiscal Years and Periods',
      summaryTitle: 'السنوات والفترات المالية',
      isPublished: true,
      isArchived: false,
    };
    const catalog = vi.fn(() => of([report]));
    const render = vi.fn(() => of(pdf));
    TestBed.configureTestingModule({
      imports: [TenantReportView],
      providers: [
        provideAppTheme(),
        {
          provide: AuthSession,
          useValue: {
            readIdentity: signal({
              ...sessionFixture,
              permissions: ['CrystalReports:View', 'FiscalYears:View'],
            }),
          },
        },
        { provide: TenantReportService, useValue: { catalog, render } },
      ],
    });
    await TestBed.inject(LocalizationRuntime).loadNamespace('core');
    const fixture = TestBed.createComponent(TenantReportView);
    fixture.componentRef.setInput('entity', 'fiscalyears');
    fixture.componentRef.setInput('filters', [{ key: 'Code', label: 'Code' }]);
    fixture.componentRef.setInput('catalogError', 'Catalog failure');
    fixture.componentRef.setInput('unavailable', 'No published report');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelectorAll('aside nav a')).toHaveLength(2);
    fixture.componentInstance.tab.set('options');
    await fixture.whenStable();
    expect(host.querySelectorAll('aside [role=tabpanel]:not([hidden]) a')).toHaveLength(2);
    expect(host.querySelector('aside a[target="_blank"]')).not.toBeNull();
    expect(host.querySelector('aside a[download]')?.getAttribute('download')).toBe('report.pdf');
    expect(host.querySelector('erp-pdf-viewer nav')).toBeNull();

    fixture.componentRef.setInput('showFilterBar', false);
    await fixture.whenStable();
    expect(host.querySelector('aside')).toBeNull();
    expect(host.querySelectorAll('erp-pdf-viewer nav a')).toHaveLength(2);
  });

  it('shows the catalog failure and a retried empty result without waiting for a PDF', async () => {
    const catalog = vi
      .fn()
      .mockReturnValueOnce(throwError(() => new Error('catalog unavailable')))
      .mockReturnValue(of([]));
    const render = vi.fn();
    TestBed.configureTestingModule({
      imports: [TenantReportView],
      providers: [
        provideAppTheme(),
        {
          provide: AuthSession,
          useValue: {
            readIdentity: signal({
              ...sessionFixture,
              permissions: ['CrystalReports:View', 'FiscalYears:View'],
            }),
          },
        },
        { provide: TenantReportService, useValue: { catalog, render } },
      ],
    });
    const fixture = TestBed.createComponent(TenantReportView);
    fixture.componentRef.setInput('entity', 'fiscalyears');
    fixture.componentRef.setInput('filters', []);
    fixture.componentRef.setInput('catalogError', 'Catalog failure');
    fixture.componentRef.setInput('unavailable', 'No published report');
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Catalog failure');
    fixture.componentInstance.catalog.refresh();
    await fixture.whenStable();
    expect(host.textContent).toContain('No published report');
    expect(catalog).toHaveBeenCalledTimes(2);
    expect(render).not.toHaveBeenCalled();
  });

  it('exposes PDF actions to the host header without duplicating them in Options', async () => {
    vi.stubGlobal('navigator', { pdfViewerEnabled: true, userAgent: 'fixture' });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = vi.fn(() => 'blob:https://fixture.test/report');
        static override revokeObjectURL = vi.fn();
      },
    );
    const pdf = await validatePdfDocument(new Blob(['%PDF-fixture'], { type: 'application/pdf' }));
    const report: TenantReport = {
      id: '6c5f9190-1bc9-49a2-963c-100000000001',
      entityKey: 'fiscalyears',
      displayName: 'Fiscal Years',
      summarySubject: 'Fiscal Years and Periods',
      summaryTitle: 'السنوات والفترات المالية',
      isPublished: true,
      isArchived: false,
      canDownloadSource: true,
      canUploadVersion: true,
    };
    TestBed.configureTestingModule({
      imports: [TenantReportView],
      providers: [
        provideAppTheme(),
        {
          provide: AuthSession,
          useValue: {
            readIdentity: signal({
              ...sessionFixture,
              permissions: ['CrystalReports:View', 'FiscalYears:View'],
            }),
          },
        },
        {
          provide: TenantReportService,
          useValue: { catalog: vi.fn(() => of([report])), render: vi.fn(() => of(pdf)) },
        },
      ],
    });
    await TestBed.inject(LocalizationRuntime).loadNamespace('core');
    const fixture = TestBed.createComponent(TenantReportView);
    fixture.componentRef.setInput('entity', 'fiscalyears');
    fixture.componentRef.setInput('externalActions', true);
    fixture.componentRef.setInput('filters', [{ key: 'Code', label: 'Code' }]);
    fixture.componentRef.setInput('catalogError', 'Catalog failure');
    fixture.componentRef.setInput('unavailable', 'No published report');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.headerActions()).not.toBeNull();
    expect(host.querySelector('erp-pdf-viewer nav')).toBeNull();
    fixture.componentInstance.tab.set('options');
    await fixture.whenStable();
    expect(host.querySelector('[data-testid=download-source]')).not.toBeNull();
    expect(host.querySelector('[data-testid=upload-source]')).not.toBeNull();
  });
});
