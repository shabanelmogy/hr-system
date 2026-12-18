import * as z from 'zod/mini';

export const tenantCrystalReportRights = ['Run', 'Download', 'Upload', 'Publish'] as const;
export type TenantCrystalReportRight = (typeof tenantCrystalReportRights)[number];
export type TenantCrystalReportStatus = 'published' | 'draft' | 'archived';

const validationStatuses = ['Pending', 'Valid', 'Invalid', 'NeedsRevalidation'] as const;
export type TenantCrystalReportValidationStatus = (typeof validationStatuses)[number];

const rightSchema = z.enum(tenantCrystalReportRights);
const validationStatusSchema = z.enum(validationStatuses);

export const supportedCrystalEntitySchema = z.object({
  entityKey: z.string().check(z.minLength(1)),
  scope: z.enum(['global', 'tenant-company']),
  filters: z.array(z.string()),
  contractSchemaVersion: z.number().check(z.int(), z.minimum(1)),
  contractFingerprint: z.string(),
});
export type SupportedCrystalEntity = z.infer<typeof supportedCrystalEntitySchema>;
export const supportedCrystalEntityListSchema = z.array(supportedCrystalEntitySchema);

export const tenantCrystalReportListItemSchema = z.object({
  id: z.string().check(z.minLength(1)),
  entityKey: z.string().check(z.minLength(1)),
  reportKey: z.string().check(z.minLength(1)),
  displayName: z.string().check(z.minLength(1)),
  summaryTitle: z.nullable(z.string()),
  summarySubject: z.nullable(z.string()),
  description: z.nullable(z.string()),
  currentVersionNumber: z.nullable(z.number().check(z.int(), z.minimum(1))),
  isPublished: z.boolean(),
  isArchived: z.boolean(),
  rowVersion: z.string().check(z.minLength(1)),
  updatedOn: z.nullable(z.string()),
});
export type TenantCrystalReportListItem = z.infer<typeof tenantCrystalReportListItemSchema>;

export const tenantCrystalReportPageSchema = z.object({
  items: z.array(tenantCrystalReportListItemSchema),
  totalCount: z.number().check(z.int(), z.minimum(0)),
});
export type TenantCrystalReportPage = z.infer<typeof tenantCrystalReportPageSchema>;

export const tenantCrystalReportVersionSchema = z.object({
  id: z.string().check(z.minLength(1)),
  versionNumber: z.number().check(z.int(), z.minimum(1)),
  originalFileName: z.string().check(z.minLength(1)),
  size: z.number().check(z.int(), z.minimum(0)),
  sha256: z.string().check(z.minLength(1)),
  summaryTitle: z.nullable(z.string()),
  summarySubject: z.nullable(z.string()),
  validationStatus: validationStatusSchema,
  validationReason: z.nullable(z.string()),
  validationContractSchemaVersion: z.nullable(z.number().check(z.int(), z.minimum(1))),
  validationContractFingerprint: z.nullable(z.string()),
  isPublished: z.boolean(),
  createdOn: z.string().check(z.minLength(1)),
});
export type TenantCrystalReportVersion = z.infer<typeof tenantCrystalReportVersionSchema>;

export const tenantCrystalReportAccessGrantSchema = z.object({
  roleId: z.string().check(z.minLength(1)),
  roleName: z.string().check(z.minLength(1)),
  rights: z.array(rightSchema),
});
export type TenantCrystalReportAccessGrant = z.infer<typeof tenantCrystalReportAccessGrantSchema>;
export const tenantCrystalReportAccessListSchema = z.array(tenantCrystalReportAccessGrantSchema);

export const tenantCrystalReportRoleOptionSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1)),
});
export type TenantCrystalReportRoleOption = z.infer<typeof tenantCrystalReportRoleOptionSchema>;
export const tenantCrystalReportRoleOptionListSchema = z.array(tenantCrystalReportRoleOptionSchema);

export const tenantCrystalReportDetailSchema = z.object({
  id: z.string().check(z.minLength(1)),
  entityKey: z.string().check(z.minLength(1)),
  reportKey: z.string().check(z.minLength(1)),
  displayName: z.string().check(z.minLength(1)),
  description: z.nullable(z.string()),
  currentVersionNumber: z.nullable(z.number().check(z.int(), z.minimum(1))),
  isPublished: z.boolean(),
  isArchived: z.boolean(),
  rowVersion: z.string().check(z.minLength(1)),
  createdOn: z.string().check(z.minLength(1)),
  updatedOn: z.nullable(z.string()),
  versions: z.array(tenantCrystalReportVersionSchema),
  access: z.array(tenantCrystalReportAccessGrantSchema),
});
export type TenantCrystalReportDetail = z.infer<typeof tenantCrystalReportDetailSchema>;

export const discoveredCrystalReportSchema = z.object({
  sourceId: z.string().check(z.minLength(1)),
  entityKey: z.string().check(z.minLength(1)),
  reportKey: z.string().check(z.minLength(1)),
  fileName: z.string().check(z.minLength(1)),
  displayName: z.string().check(z.minLength(1)),
  subject: z.nullable(z.string()),
  size: z.number().check(z.int(), z.minimum(0)),
  sha256: z.string().check(z.minLength(1)),
  lastModifiedUtc: z.string().check(z.minLength(1)),
  isImportable: z.boolean(),
  validationReason: z.nullable(z.string()),
  isImported: z.boolean(),
});
export type DiscoveredCrystalReport = z.infer<typeof discoveredCrystalReportSchema>;
export const discoveredCrystalReportListSchema = z.array(discoveredCrystalReportSchema);

export const maxCrystalReportBytes = 10 * 1024 * 1024;

export function crystalReportFileError(file: File | null): 'required' | 'invalid' | null {
  if (!file) return 'required';
  const validName = file.name.trim().toLowerCase().endsWith('.rpt');
  const validSize = file.size > 0 && file.size <= maxCrystalReportBytes;
  return validName && validSize ? null : 'invalid';
}

export function canPublishCrystalVersion(
  status: TenantCrystalReportValidationStatus,
  canPublish: boolean,
  isArchived: boolean,
): boolean {
  return canPublish && !isArchived && status === 'Valid';
}

export function canRevalidateCrystalVersion(canUpload: boolean, isArchived: boolean): boolean {
  return canUpload && !isArchived;
}

export function parseContentDispositionFilename(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const utf8 = header.match(/filename\*=UTF-8''([^;\r\n]+)/i);
  if (utf8?.[1]) {
    try {
      const decoded = decodeURIComponent(utf8[1].trim());
      if (decoded) return decoded;
    } catch {
      // Fall back to quoted/unquoted filename parsing when percent-encoding is malformed.
    }
  }
  const plain = header.match(/filename="?([^";\r\n]+)"?/i);
  const candidate = plain?.[1]?.trim();
  return candidate || fallback;
}
