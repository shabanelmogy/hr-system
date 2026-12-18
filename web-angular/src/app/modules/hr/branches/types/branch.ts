import * as z from 'zod/mini';

const id = z.int().check(z.positive());
const date = z.iso.date();
const branchSchema = z.object({
  id,
  resource: z.literal('branches'),
  code: z.string(),
  nameEn: z.string(),
  nameAr: z.string(),
  isDeleted: z.boolean(),
  isOperationallyActive: z.boolean(),
  isHeadquarters: z.boolean(),
  timeZoneId: z.nullable(z.string()),
  email: z.nullable(z.string()),
  phone: z.nullable(z.string()),
  openedOn: z.nullable(date),
  closedOn: z.nullable(date),
  managerId: z.nullable(id),
});
const pageSchema = z.object({
  items: z.array(branchSchema),
  metaData: z.object({
    totalCount: z.int().check(z.minimum(0)),
    hasNext: z.boolean(),
    totalPages: z.int().check(z.minimum(0)),
  }),
});
export type Branch = z.infer<typeof branchSchema>;
export const parseBranch = (body: unknown) => branchSchema.parse(body);
export const parseBranchPage = (body: unknown) => pageSchema.parse(body);

export const branchSortKeys = ['nameEn', 'nameAr', 'code'] as const;
export type BranchQuery = {
  pageNumber: number;
  pageSize: number;
  search: string;
  status: 'active' | 'archived' | 'all';
  sortBy: (typeof branchSortKeys)[number];
  sortDirection: 'asc' | 'desc';
};
export const initialBranchQuery: BranchQuery = {
  pageNumber: 1,
  pageSize: 10,
  search: '',
  status: 'active',
  sortBy: 'nameEn',
  sortDirection: 'asc',
};

export const emptyBranchDraft = {
  code: '',
  nameEn: '',
  nameAr: '',
  timeZoneId: 'UTC',
  openedOn: '',
  email: '',
  phone: '',
  isHeadquarters: false,
};
export type BranchDraft = typeof emptyBranchDraft;
