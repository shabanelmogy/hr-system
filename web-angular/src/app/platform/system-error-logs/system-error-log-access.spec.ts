import { sessionFixture } from '../auth/auth.fixture';
import {
  errorLogSettingsAllowed,
  errorLogSettingsEditAllowed,
  systemErrorLogDetailsAllowed,
  systemErrorLogExportAllowed,
  systemErrorLogsAllowed,
  companyErrorLogsAllowed,
  ERROR_LOG_SCOPE,
  injectErrorLogAccess,
} from './system-error-log-access';
import { TestBed } from '@angular/core/testing';

const actor = { ...sessionFixture, roles: ['super_admin'], permissions: ['SystemErrorLogs:View'] };
describe('system error log access', () => {
  it('keeps company view, detail and export grants independent of system access', () => {
    const company = { ...sessionFixture, roles: ['admin'], permissions: ['ErrorLogs:View'] };
    TestBed.configureTestingModule({
      providers: [{ provide: ERROR_LOG_SCOPE, useValue: 'company' }],
    });
    try {
      const access = TestBed.runInInjectionContext(injectErrorLogAccess);
      expect(access.read(company)).toBe(true);
      expect(access.detail(company)).toBe(false);
      expect(access.export(company)).toBe(false);
      expect(
        access.detail({ ...company, permissions: ['ErrorLogs:View', 'ErrorLogs:ViewDetails'] }),
      ).toBe(true);
      expect(companyErrorLogsAllowed({ ...company, roles: ['super_admin'] })).toBe(false);
      expect(companyErrorLogsAllowed({ ...company, companyId: 0 })).toBe(false);
      expect(systemErrorLogsAllowed(company)).toBe(false);
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('keeps list, detail, export, and settings grants independent', () => {
    expect(systemErrorLogsAllowed(actor)).toBe(true);
    expect(systemErrorLogDetailsAllowed(actor)).toBe(false);
    expect(systemErrorLogExportAllowed(actor)).toBe(false);
    expect(errorLogSettingsAllowed(actor)).toBe(false);
  });
  it('requires settings view and edit grants and a mutable tenant', () => {
    const editable = { ...actor, permissions: ['ErrorLogSettings:View', 'ErrorLogSettings:Edit'] };
    expect(errorLogSettingsEditAllowed(editable)).toBe(true);
    expect(errorLogSettingsEditAllowed({ ...editable, tenantReadOnly: true })).toBe(false);
  });
});
