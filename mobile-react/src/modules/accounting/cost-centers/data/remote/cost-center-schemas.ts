import { z } from 'zod';
import { pageMetadataSchema } from '@/src/core/api';

import type {
  CostCenter,
  CostCenterBulkResponse,
  CostCenterLookup,
  CostCenterPage,
} from '../../domain/models/cost-center';

const nullableString = z.string().nullish().transform((value) => value ?? undefined);
const nullableNumber = z.number().nullish().transform((value) => value ?? undefined);

export const costCenterSchema: z.ZodType<CostCenter> = z.object({
  id: z.number().int().positive(),
  code: z.string().min(1),
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  isDeleted: z.boolean(),
  createdOn: z.string().min(1),
  updatedOn: nullableString,
  descriptionEn: nullableString,
  descriptionAr: nullableString,
  parentCostCenterId: nullableNumber,
  parentNameEn: nullableString,
  parentNameAr: nullableString,
  managerId: nullableNumber,
}).passthrough() as z.ZodType<CostCenter>;

export const costCenterPageSchema: z.ZodType<CostCenterPage> = z.object({
  items: z.array(costCenterSchema),
  metaData: pageMetadataSchema,
});

export const costCenterLookupSchema: z.ZodType<CostCenterLookup[]> = z.array(
  z.object({
    id: z.number().int().positive(),
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAr: z.string().min(1),
  }),
);

export const costCenterBulkResponseSchema: z.ZodType<CostCenterBulkResponse> = z.object({
  createdCount: z.number().int().nonnegative(),
});
