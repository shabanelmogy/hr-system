import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ThemeService } from '../../../../../theme/public-api';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { TenantReportService } from './tenant-report-service';

it('reads the current palette on each tenant PDF request without changing criteria', async () => {
  const palette = signal('green');
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ThemeService, useValue: { palette } },
      { provide: ERP_API_ORIGIN, useValue: 'https://localhost:7037' },
      { provide: BrowserMutationSecurity, useValue: { csrf: async () => 'token' } },
    ],
  });
  const service = TestBed.inject(TenantReportService);
  const http = TestBed.inject(HttpTestingController);
  const report = {
    id: 'fiscal',
    entityKey: 'fiscalyears',
    displayName: 'Fiscal years',
    summaryTitle: null,
    summarySubject: null,
    isPublished: true,
    isArchived: false,
  };
  const filters = { Code: 'FY-2026' };
  for (const selected of ['green', 'orange']) {
    palette.set(selected);
    const sub = service.render(report, 'ar', filters).subscribe();
    await Promise.resolve();
    const request = http.expectOne('https://localhost:7037/api/v1/crystal-reports/fiscal/render');
    expect(request.request.body).toEqual({ language: 'ar', filters, palette: selected });
    sub.unsubscribe();
  }
  http.verify();
});
