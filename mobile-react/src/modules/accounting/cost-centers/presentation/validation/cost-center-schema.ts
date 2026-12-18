import type { TFunction } from 'i18next';
import { z } from 'zod';

export const createCostCenterSchema = (t: TFunction) =>
  z.object({
    code: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(50)
      .regex(/^[A-Za-z0-9._-]+$/, t('organizationalStructure.validation.code')),
    nameEn: z.string().trim().min(1, t('validation.required')).max(200),
    nameAr: z.string().trim().min(1, t('validation.required')).max(200),
    descriptionEn: z.string().max(2000),
    descriptionAr: z.string().max(2000),
    parentCostCenterId: z.number().int().nonnegative(),
  });
