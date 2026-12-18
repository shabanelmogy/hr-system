import { z } from 'zod';
import { pageMetadataSchema } from '@/src/core/api';

import type { Branch, BranchBulkResponse, BranchLookup, BranchPage } from '../../domain/models/branch';

const nullableString = z.string().nullish().transform((value) => value ?? undefined);

export const branchSchema: z.ZodType<Branch> = z.object({
  id: z.number().int().positive(),
  code: z.string().min(1),
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  isDeleted: z.boolean(),
  createdOn: z.string().min(1),
  updatedOn: nullableString,
  timeZoneId: nullableString,
  openedOn: nullableString,
  closedOn: nullableString,
  email: nullableString,
  phone: nullableString,
  isHeadquarters: z.boolean().optional().default(false),
  isOperationallyActive: z.boolean(),
}).passthrough() as z.ZodType<Branch>;

export const branchPageSchema: z.ZodType<BranchPage> = z.object({
  items: z.array(branchSchema),
  metaData: pageMetadataSchema,
});

export const branchLookupSchema: z.ZodType<BranchLookup[]> = z.array(
  z.object({
    id: z.number().int().positive(),
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAr: z.string().min(1),
  }),
);

export const branchBulkResponseSchema: z.ZodType<BranchBulkResponse> = z.object({
  createdCount: z.number().int().nonnegative(),
});
