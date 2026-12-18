import {
  canPublishCrystalVersion,
  canRevalidateCrystalVersion,
  crystalReportFileError,
  maxCrystalReportBytes,
  parseContentDispositionFilename,
  tenantCrystalReportDetailSchema,
  tenantCrystalReportPageSchema,
} from './tenant-crystal-report';

describe('Tenant Crystal report contracts and rules', () => {
  it('validates .rpt file presence, extension, and 10 MiB limit', () => {
    expect(crystalReportFileError(null)).toBe('required');
    expect(crystalReportFileError(new File(['rpt'], 'summary.pdf'))).toBe('invalid');
    expect(crystalReportFileError(new File([], 'empty.rpt'))).toBe('invalid');
    const oversized = {
      name: 'huge.rpt',
      size: maxCrystalReportBytes + 1,
    } as File;
    expect(crystalReportFileError(oversized)).toBe('invalid');
    expect(crystalReportFileError(new File(['RPT'], 'Countries.RPT'))).toBeNull();
  });

  it('enforces version publish and revalidation lifecycle gates', () => {
    expect(canPublishCrystalVersion('Valid', true, false)).toBe(true);
    expect(canPublishCrystalVersion('Invalid', true, false)).toBe(false);
    expect(canPublishCrystalVersion('Pending', true, false)).toBe(false);
    expect(canPublishCrystalVersion('Valid', false, false)).toBe(false);
    expect(canPublishCrystalVersion('Valid', true, true)).toBe(false);

    expect(canRevalidateCrystalVersion(true, false)).toBe(true);
    expect(canRevalidateCrystalVersion(false, false)).toBe(false);
    expect(canRevalidateCrystalVersion(true, true)).toBe(false);
  });

  it('parses Content-Disposition filenames and strict management payloads', () => {
    expect(
      parseContentDispositionFilename(
        'attachment; filename="fallback.rpt"; filename*=UTF-8\'\'address%20types.rpt',
        'default.rpt',
      ),
    ).toBe('address types.rpt');
    expect(
      parseContentDispositionFilename('attachment; filename="report.rpt"', 'default.rpt'),
    ).toBe('report.rpt');
    expect(parseContentDispositionFilename(null, 'default.rpt')).toBe('default.rpt');

    const page = tenantCrystalReportPageSchema.parse({
      items: [
        {
          id: 'rpt-1',
          entityKey: 'addresstypes',
          reportKey: 'address-types-summary',
          displayName: 'Address Types Summary',
          summaryTitle: null,
          summarySubject: null,
          description: null,
          currentVersionNumber: 1,
          isPublished: true,
          isArchived: false,
          rowVersion: 'v1',
          updatedOn: '2026-11-13T00:00:00Z',
        },
      ],
      totalCount: 1,
    });
    expect(page.items[0]?.id).toBe('rpt-1');

    const detail = tenantCrystalReportDetailSchema.parse({
      id: 'rpt-1',
      entityKey: 'addresstypes',
      reportKey: 'address-types-summary',
      displayName: 'Address Types Summary',
      description: 'Directory report',
      currentVersionNumber: 1,
      isPublished: true,
      isArchived: false,
      rowVersion: 'v1',
      createdOn: '2026-11-13T00:00:00Z',
      updatedOn: null,
      versions: [],
      access: [{ roleId: 'role-1', roleName: 'Admin', rights: ['Run', 'Download'] }],
    });
    expect(detail.access[0]?.rights).toEqual(['Run', 'Download']);
  });
});
