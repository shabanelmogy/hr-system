import * as z from 'zod/mini';

export const orgResources = [
  'departments',
  'divisions',
  'job-levels',
  'job-titles',
  'job-descriptions',
  'positions',
] as const;

export type OrgResource = (typeof orgResources)[number];

export function isOrgResource(value: string | null | undefined): value is OrgResource {
  return !!value && (orgResources as readonly string[]).includes(value);
}

export const orgLookupSchema = z.object({
  id: z.int(),
  code: z.string(),
  nameEn: z.string(),
  nameAr: z.string(),
});

export const orgLookupListSchema = z.array(orgLookupSchema);
export type OrgLookup = z.infer<typeof orgLookupSchema>;

export const orgItemSchema = z.object({
  id: z.int(),
  resource: z.string(),
  code: z.string(),
  nameEn: z.string(),
  nameAr: z.string(),
  isDeleted: z.boolean(),
  descriptionEn: z.optional(z.nullable(z.string())),
  descriptionAr: z.optional(z.nullable(z.string())),
  branchId: z.optional(z.nullable(z.int())),
  branchNameEn: z.optional(z.nullable(z.string())),
  branchNameAr: z.optional(z.nullable(z.string())),
  parentDepartmentId: z.optional(z.nullable(z.int())),
  parentNameEn: z.optional(z.nullable(z.string())),
  parentNameAr: z.optional(z.nullable(z.string())),
  departmentId: z.optional(z.nullable(z.int())),
  departmentNameEn: z.optional(z.nullable(z.string())),
  departmentNameAr: z.optional(z.nullable(z.string())),
  divisionId: z.optional(z.nullable(z.int())),
  divisionNameEn: z.optional(z.nullable(z.string())),
  divisionNameAr: z.optional(z.nullable(z.string())),
  jobTitleId: z.optional(z.nullable(z.int())),
  jobTitleNameEn: z.optional(z.nullable(z.string())),
  jobTitleNameAr: z.optional(z.nullable(z.string())),
  jobLevelId: z.optional(z.nullable(z.int())),
  jobLevelNameEn: z.optional(z.nullable(z.string())),
  jobLevelNameAr: z.optional(z.nullable(z.string())),
  costCenterCode: z.optional(z.nullable(z.string())),
  levelOrder: z.optional(z.nullable(z.int())),
  minSalary: z.optional(z.nullable(z.number())),
  maxSalary: z.optional(z.nullable(z.number())),
  currencyCode: z.optional(z.nullable(z.string())),
  canManageOthers: z.optional(z.boolean()),
  isManagementLevel: z.optional(z.boolean()),
  targetHeadcount: z.optional(z.nullable(z.int())),
  version: z.optional(z.nullable(z.string())),
  purposeEn: z.optional(z.nullable(z.string())),
  purposeAr: z.optional(z.nullable(z.string())),
  responsibilitiesEn: z.optional(z.nullable(z.string())),
  responsibilitiesAr: z.optional(z.nullable(z.string())),
  requirementsEn: z.optional(z.nullable(z.string())),
  requirementsAr: z.optional(z.nullable(z.string())),
  minExperienceYears: z.optional(z.nullable(z.int())),
  revisionNotes: z.optional(z.nullable(z.string())),
  jobDescriptionStatus: z.optional(z.nullable(z.union([z.number(), z.string()]))),
  effectiveDate: z.optional(z.nullable(z.string())),
  expiryDate: z.optional(z.nullable(z.string())),
  decisionReason: z.optional(z.nullable(z.string())),
  isCentralized: z.optional(z.boolean()),
});

export type OrgItem = z.infer<typeof orgItemSchema>;

export const orgPageSchema = z.object({
  items: z.array(orgItemSchema),
  metaData: z.object({
    totalCount: z.int(),
    totalPages: z.int(),
    hasNext: z.boolean(),
  }),
});

export type OrgPage = z.infer<typeof orgPageSchema>;

export function parseOrgItem(value: unknown): OrgItem {
  return orgItemSchema.parse(value);
}

export function parseOrgPage(value: unknown): OrgPage {
  return orgPageSchema.parse(value);
}

export function parseOrgLookups(value: unknown): readonly OrgLookup[] {
  return orgLookupListSchema.parse(value);
}

export const orgSortKeys = ['code', 'nameEn', 'nameAr'] as const;
export type OrgSortKey = (typeof orgSortKeys)[number];

export type OrgQuery = {
  pageNumber: number;
  pageSize: number;
  search: string;
  status: 'active' | 'archived' | 'all';
  sortBy: OrgSortKey;
  sortDirection: 'asc' | 'desc';
};

export const initialOrgQuery: OrgQuery = {
  pageNumber: 1,
  pageSize: 10,
  search: '',
  status: 'active',
  sortBy: 'code',
  sortDirection: 'asc',
};

export type OrgDraft = {
  code: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  isCentralized: boolean;
  branchId: string;
  parentDepartmentId: string;
  departmentId: string;
  divisionId: string;
  jobTitleId: string;
  jobLevelId: string;
  costCenterCode: string;
  levelOrder: string;
  minSalary: string;
  maxSalary: string;
  currencyCode: string;
  canManageOthers: boolean;
  isManagementLevel: boolean;
  targetHeadcount: string;
  version: string;
  purposeEn: string;
  purposeAr: string;
  responsibilitiesEn: string;
  responsibilitiesAr: string;
  requirementsEn: string;
  requirementsAr: string;
  minExperienceYears: string;
  revisionNotes: string;
};

export const emptyOrgDraft: OrgDraft = {
  code: '',
  nameEn: '',
  nameAr: '',
  descriptionEn: '',
  descriptionAr: '',
  isCentralized: false,
  branchId: '',
  parentDepartmentId: '',
  departmentId: '',
  divisionId: '',
  jobTitleId: '',
  jobLevelId: '',
  costCenterCode: '',
  levelOrder: '',
  minSalary: '',
  maxSalary: '',
  currencyCode: '',
  canManageOthers: false,
  isManagementLevel: false,
  targetHeadcount: '',
  version: '',
  purposeEn: '',
  purposeAr: '',
  responsibilitiesEn: '',
  responsibilitiesAr: '',
  requirementsEn: '',
  requirementsAr: '',
  minExperienceYears: '',
  revisionNotes: '',
};

export function itemToOrgDraft(row: OrgItem): OrgDraft {
  return {
    code: row.code,
    nameEn: row.nameEn,
    nameAr: row.nameAr,
    descriptionEn: row.descriptionEn ?? '',
    descriptionAr: row.descriptionAr ?? '',
    isCentralized: row.isCentralized ?? !row.branchId,
    branchId: row.branchId ? String(row.branchId) : '',
    parentDepartmentId: row.parentDepartmentId ? String(row.parentDepartmentId) : '',
    departmentId: row.departmentId ? String(row.departmentId) : '',
    divisionId: row.divisionId ? String(row.divisionId) : '',
    jobTitleId: row.jobTitleId ? String(row.jobTitleId) : '',
    jobLevelId: row.jobLevelId ? String(row.jobLevelId) : '',
    costCenterCode: row.costCenterCode ?? '',
    levelOrder: row.levelOrder != null ? String(row.levelOrder) : '',
    minSalary: row.minSalary != null ? String(row.minSalary) : '',
    maxSalary: row.maxSalary != null ? String(row.maxSalary) : '',
    currencyCode: row.currencyCode ?? '',
    canManageOthers: row.canManageOthers ?? false,
    isManagementLevel: row.isManagementLevel ?? false,
    targetHeadcount: row.targetHeadcount != null ? String(row.targetHeadcount) : '',
    version: row.version ?? '',
    purposeEn: row.purposeEn ?? '',
    purposeAr: row.purposeAr ?? '',
    responsibilitiesEn: row.responsibilitiesEn ?? '',
    responsibilitiesAr: row.responsibilitiesAr ?? '',
    requirementsEn: row.requirementsEn ?? '',
    requirementsAr: row.requirementsAr ?? '',
    minExperienceYears: row.minExperienceYears != null ? String(row.minExperienceYears) : '',
    revisionNotes: row.revisionNotes ?? '',
  };
}

function toOptionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function toOptionalInt(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) ? parsed : null;
}

function toOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function draftToOrgMutation(resource: OrgResource, draft: OrgDraft) {
  return {
    code: draft.code.trim(),
    nameEn: draft.nameEn.trim(),
    nameAr: draft.nameAr.trim(),
    descriptionEn: toOptionalText(draft.descriptionEn),
    descriptionAr: toOptionalText(draft.descriptionAr),
    branchId:
      resource === 'departments' && !draft.isCentralized ? toOptionalInt(draft.branchId) : null,
    parentDepartmentId: resource === 'departments' ? toOptionalInt(draft.parentDepartmentId) : null,
    departmentId: resource === 'divisions' ? toOptionalInt(draft.departmentId) : null,
    divisionId: resource === 'positions' ? toOptionalInt(draft.divisionId) : null,
    jobTitleId:
      resource === 'positions' || resource === 'job-descriptions'
        ? toOptionalInt(draft.jobTitleId)
        : null,
    jobLevelId:
      resource === 'positions' || resource === 'job-titles'
        ? toOptionalInt(draft.jobLevelId)
        : null,
    costCenterCode:
      resource === 'departments' || resource === 'divisions' || resource === 'positions'
        ? toOptionalText(draft.costCenterCode)
        : null,
    levelOrder: resource === 'job-levels' ? toOptionalInt(draft.levelOrder) : null,
    minSalary: resource === 'job-levels' ? toOptionalNumber(draft.minSalary) : null,
    maxSalary: resource === 'job-levels' ? toOptionalNumber(draft.maxSalary) : null,
    currencyCode: resource === 'job-levels' ? toOptionalText(draft.currencyCode) : null,
    canManageOthers: resource === 'job-titles' ? draft.canManageOthers : false,
    isManagementLevel: resource === 'job-levels' ? draft.isManagementLevel : false,
    targetHeadcount: resource === 'positions' ? toOptionalInt(draft.targetHeadcount) : null,
    version: resource === 'job-descriptions' ? toOptionalText(draft.version) : null,
    purposeEn: resource === 'job-descriptions' ? toOptionalText(draft.purposeEn) : null,
    purposeAr: resource === 'job-descriptions' ? toOptionalText(draft.purposeAr) : null,
    responsibilitiesEn:
      resource === 'job-descriptions' ? toOptionalText(draft.responsibilitiesEn) : null,
    responsibilitiesAr:
      resource === 'job-descriptions' ? toOptionalText(draft.responsibilitiesAr) : null,
    requirementsEn: resource === 'job-descriptions' ? toOptionalText(draft.requirementsEn) : null,
    requirementsAr: resource === 'job-descriptions' ? toOptionalText(draft.requirementsAr) : null,
    minExperienceYears:
      resource === 'job-descriptions' ? toOptionalInt(draft.minExperienceYears) : null,
    revisionNotes: resource === 'job-descriptions' ? toOptionalText(draft.revisionNotes) : null,
  };
}
