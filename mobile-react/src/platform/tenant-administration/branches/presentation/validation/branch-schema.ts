import type { TFunction } from 'i18next';
import { z } from 'zod';

export const createBranchSchema = (t: TFunction) =>
  z.object({
    code: z
      .string()
      .trim()
      .min(1, t('validation.required'))
      .max(50)
      .regex(/^[A-Za-z0-9._-]+$/, t('organizationalStructure.validation.code')),
    nameEn: z.string().trim().min(1, t('validation.required')).max(200),
    nameAr: z.string().trim().min(1, t('validation.required')).max(200),
    timeZoneId: z.string().max(128),
    openedOn: z.string(),
    email: z.union([z.literal(''), z.string().trim().email(t('validation.invalidEmail')).max(254)]),
    phone: z.string().max(50),
    isHeadquarters: z.boolean(),
  });
