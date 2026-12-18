import * as z from 'zod/mini';
import type { Session } from '../../auth/session.public-api';

export const messageLogId = z.uuid();
export const messageStatus = z.enum(['pending', 'accepted', 'failed', 'cancelled', 'uncertain']);
export const messageTemplate = z.enum(['email-confirmation', 'password-reset', 'user-invitation']);
const messagePhase = z.enum([
  'configuration',
  'render',
  'connect',
  'authenticate',
  'send',
  'accepted',
  'disconnect',
]);
const messageCause = z.enum([
  'disabled',
  'configuration',
  'content',
  'connection',
  'authentication',
  'rejected',
  'cancelled',
  'communication',
  'unknown',
]);
const row = z.object({
  id: messageLogId,
  startedOnUtc: z.iso.datetime(),
  completedOnUtc: z.nullable(z.iso.datetime()),
  durationMs: z.nullable(z.int().check(z.minimum(0))),
  type: z.literal('email'),
  templateId: messageTemplate,
  language: z.enum(['en', 'ar']),
  recipient: z.string().check(z.maxLength(320)),
  subject: z.string().check(z.maxLength(512)),
  status: messageStatus,
  phase: messagePhase,
  cause: z.nullable(messageCause),
  smtpStatusCode: z.nullable(z.int().check(z.minimum(100), z.maximum(599))),
  correlationId: z.nullable(z.string()),
  snapshotTruncated: z.boolean(),
});
const page = z.object({
  items: z.array(row),
  totalCount: z.int().check(z.minimum(0)),
  page: z.int().check(z.positive()),
  pageSize: z.int().check(z.positive()),
});
const detail = z.object({
  entry: row,
  snapshotHtml: z.nullable(z.string().check(z.maxLength(65536))),
});
export type MessageLog = z.infer<typeof row>;
export type MessageStatus = z.infer<typeof messageStatus>;
export type MessageTemplate = z.infer<typeof messageTemplate>;
export interface MessageCriteria {
  fromUtc?: string;
  toUtc?: string;
  status?: MessageStatus;
  templateId?: MessageTemplate;
  recipient?: string;
  search?: string;
  page: number;
  pageSize: number;
}

export function parseMessagePage(value: unknown, criteria: MessageCriteria) {
  const result = page.parse(value);
  if (
    result.page !== criteria.page ||
    result.pageSize !== criteria.pageSize ||
    result.items.length > Math.min(result.totalCount, result.pageSize) ||
    new Set(result.items.map((item) => item.id.toLowerCase())).size !== result.items.length
  )
    throw Error('Invalid message log page');
  return result;
}

export function parseMessageDetail(value: unknown, id: string) {
  const result = detail.parse(value);
  if (result.entry.id.toLowerCase() !== id.toLowerCase()) throw Error('Unexpected message log ID');
  return result;
}

export function messageLogsAllowed(
  actor: Session | null,
  action: 'View' | 'Export' = 'View',
): boolean {
  return (
    !!actor?.tenantId &&
    actor.companyId > 0 &&
    actor.sessionScope !== 'system' &&
    !actor.roles.some((role) => role.trim().toLowerCase() === 'super_admin') &&
    actor.permissions.includes('MessageLogs:View') &&
    (action === 'View' || actor.permissions.includes('MessageLogs:Export'))
  );
}
