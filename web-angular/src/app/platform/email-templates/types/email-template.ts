import * as z from 'zod/mini';
import type { Session } from '../../auth/session.public-api';

export const emailLanguage = z.enum(['en', 'ar']);
export const emailStatus = z.enum(['all', 'default', 'customized']);
export const emailTemplateId = z.string().check(z.regex(/^[a-z0-9-]{1,80}$/i));
const revision = z.int().check(z.minimum(0));
const template = z.object({
  id: emailTemplateId,
  nameEn: z.string(),
  nameAr: z.string(),
  language: emailLanguage,
  subject: z.string(),
  body: z.string(),
  isCustomized: z.boolean(),
  revision,
  variables: z.array(
    z.object({
      token: z.string(),
      nameEn: z.string(),
      nameAr: z.string(),
      sample: z.string(),
      subjectAllowed: z.boolean(),
      required: z.boolean(),
    }),
  ),
});
const templatePage = z.object({
  items: z.array(template),
  totalCount: revision,
  page: z.int().check(z.positive()),
  pageSize: z.int().check(z.positive()),
  revision,
});
export const emailPreview = z.object({ subject: z.string(), html: z.string(), text: z.string() });
export type EmailTemplate = z.infer<typeof template>;
export type EmailLanguage = z.infer<typeof emailLanguage>;
export type EmailStatus = z.infer<typeof emailStatus>;
export type EmailPreview = z.infer<typeof emailPreview>;
export interface EmailCriteria {
  language: EmailLanguage;
  status: EmailStatus;
  search: string;
  page: number;
  pageSize: number;
}
export interface EmailDraft {
  subject: string;
  body: string;
}

export function parseTemplatePage(value: unknown, criteria: EmailCriteria) {
  const page = templatePage.parse(value);
  if (
    page.page !== criteria.page ||
    page.pageSize !== criteria.pageSize ||
    page.items.length > Math.min(page.pageSize, page.totalCount) ||
    new Set(page.items.map((row) => row.id)).size !== page.items.length ||
    page.items.some((row) => row.language !== criteria.language || row.revision !== page.revision)
  )
    throw Error('Invalid email-template page');
  return page;
}

export function emailTemplateAllowed(
  actor: Session | null,
  action: 'View' | 'Edit' | 'Reset' = 'View',
): boolean {
  return (
    !!actor?.tenantId &&
    actor.companyId > 0 &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('CompanyEmailTemplates:View') &&
    (action === 'View' ||
      (!actor.tenantReadOnly && actor.permissions.includes('CompanyEmailTemplates:' + action)))
  );
}
