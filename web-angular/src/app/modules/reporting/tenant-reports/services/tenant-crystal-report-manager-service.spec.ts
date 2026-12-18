import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ERP_API_ORIGIN } from '../../../../config/api-origin';
import { BrowserMutationSecurity } from '../../../../platform/auth/session.public-api';
import { CommandFailure } from '../../../../shared/data/public-api';
import { TenantCrystalReportManagerService } from './tenant-crystal-report-manager-service';

const origin = 'https://localhost:7037';
const base = origin + '/api/v1/crystal-reports';

const detailFixture = {
  id: 'rpt-1',
  entityKey: 'addresstypes',
  reportKey: 'address-types-list',
  displayName: 'Address Types List',
  description: null,
  currentVersionNumber: 1,
  isPublished: true,
  isArchived: false,
  rowVersion: 'rv-1',
  createdOn: '2026-11-13T00:00:00Z',
  updatedOn: '2026-11-13T00:00:00Z',
  versions: [
    {
      id: 'ver-1',
      versionNumber: 1,
      originalFileName: 'address-types-list.rpt',
      size: 2048,
      sha256: 'abc123',
      summaryTitle: 'Address Types List',
      summarySubject: null,
      validationStatus: 'Valid' as const,
      validationReason: null,
      validationContractSchemaVersion: 1,
      validationContractFingerprint: 'fp-1',
      isPublished: true,
      createdOn: '2026-11-13T00:00:00Z',
    },
  ],
  access: [{ roleId: 'role-1', roleName: 'Admin', rights: ['Run', 'Download'] }],
};

describe('TenantCrystalReportManagerService', () => {
  let service: TenantCrystalReportManagerService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ERP_API_ORIGIN, useValue: origin },
        { provide: BrowserMutationSecurity, useValue: { csrf: () => Promise.resolve('xsrf-1') } },
      ],
    });
    service = TestBed.inject(TenantCrystalReportManagerService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('lists entities, management pages, details, and role options with credentials', async () => {
    const entitiesRead = firstValueFrom(service.listSupportedEntities());
    const entitiesReq = http.expectOne(base + '/supported-entities');
    expect(entitiesReq.request.withCredentials).toBe(true);
    entitiesReq.flush([
      {
        entityKey: 'addresstypes',
        scope: 'tenant-company',
        filters: ['NameEn'],
        contractSchemaVersion: 1,
        contractFingerprint: 'fp-1',
      },
    ]);
    expect((await entitiesRead)[0]?.entityKey).toBe('addresstypes');

    const pageRead = firstValueFrom(
      service.listForManagement({
        entityKey: 'addresstypes',
        search: 'Addr',
        status: 'published',
        page: 2,
        pageSize: 25,
      }),
    );
    const pageReq = http.expectOne((req) => req.url === base + '/manage');
    expect(pageReq.request.withCredentials).toBe(true);
    expect(pageReq.request.params.get('page')).toBe('2');
    expect(pageReq.request.params.get('pageSize')).toBe('25');
    expect(pageReq.request.params.get('status')).toBe('published');
    pageReq.flush({ items: [], totalCount: 0 });
    expect((await pageRead).totalCount).toBe(0);

    const detailRead = firstValueFrom(service.getDetail('rpt-1'));
    const detailReq = http.expectOne(base + '/manage/rpt-1');
    detailReq.flush(detailFixture);
    expect((await detailRead).versions[0]?.id).toBe('ver-1');

    const rolesRead = firstValueFrom(service.listGrantRoleOptions());
    const rolesReq = http.expectOne(base + '/grant-role-options');
    rolesReq.flush([{ id: 'role-1', name: 'Admin' }]);
    expect((await rolesRead)[0]?.name).toBe('Admin');
  });

  it('sends CSRF tokens on mutations and surfaces 409 conflicts as CommandFailure', async () => {
    const file = new File(['rpt'], 'sample.rpt');
    const created = firstValueFrom(
      service.create({ entityKey: 'addresstypes', description: 'Summary', file }),
    );
    await Promise.resolve();
    const createReq = http.expectOne(base);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.headers.get('X-ERP-XSRF')).toBe('xsrf-1');
    expect(createReq.request.body instanceof FormData).toBe(true);
    createReq.flush(detailFixture, { status: 201, statusText: 'Created' });
    expect((await created).id).toBe('rpt-1');

    const saveAccess = firstValueFrom(
      service.saveAccess('rpt-1', [{ roleId: 'role-1', rights: ['Run'] }], 'rv-1'),
    );
    await Promise.resolve();
    const accessReq = http.expectOne(base + '/rpt-1/access');
    expect(accessReq.request.method).toBe('PUT');
    expect(accessReq.request.headers.get('X-ERP-XSRF')).toBe('xsrf-1');
    accessReq.flush({}, { status: 409, statusText: 'Conflict' });
    await expect(saveAccess).rejects.toMatchObject({
      outcome: 'rejected',
      status: 409,
    });

    const archived = firstValueFrom(service.archive('rpt-1', 'rv-1'));
    await Promise.resolve();
    const deleteReq = http.expectOne(base + '/rpt-1');
    expect(deleteReq.request.method).toBe('DELETE');
    expect(deleteReq.request.body).toEqual({ rowVersion: 'rv-1' });
    deleteReq.flush(null, { status: 204, statusText: 'No Content' });
    await expect(archived).resolves.toBeUndefined();
  });

  it('downloads published and version blobs with parsed filenames', async () => {
    const download = firstValueFrom(service.downloadPublished('rpt-1', 'fallback.rpt'));
    const req = http.expectOne(base + '/rpt-1/download');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['rpt-bytes']), {
      headers: { 'Content-Disposition': 'attachment; filename="published.rpt"' },
    });
    expect((await download).fileName).toBe('published.rpt');
  });

  it('classifies uncertain transport failures when CSRF fails before dispatch', async () => {
    const security = TestBed.inject(BrowserMutationSecurity) as { csrf: () => Promise<string> };
    security.csrf = () => Promise.reject(new Error('csrf unavailable'));
    await expect(
      firstValueFrom(service.publishVersion('rpt-1', 'ver-1', 'rv-1')),
    ).rejects.toBeInstanceOf(CommandFailure);
  });
});
