export const statuses = [
  "pending",
  "accepted",
  "failed",
  "cancelled",
  "uncertain",
] as const;
export const templates = [
  "email-confirmation",
  "password-reset",
  "user-invitation",
] as const;
export type MessageStatus = (typeof statuses)[number];
export type MessageTemplate = (typeof templates)[number];

export interface MessageLog {
  id: string;
  startedOnUtc: string;
  completedOnUtc: string | null;
  durationMs: number | null;
  type: "email";
  templateId: MessageTemplate;
  language: "en" | "ar";
  recipient: string;
  subject: string;
  status: MessageStatus;
  phase: string;
  cause: string | null;
  smtpStatusCode: number | null;
  correlationId: string | null;
  snapshotTruncated: boolean;
}

export interface MessageLogCriteria {
  page: number;
  pageSize: number;
  status?: MessageStatus;
  templateId?: MessageTemplate;
  recipient?: string;
  search?: string;
  fromUtc?: string;
  toUtc?: string;
}

export interface MessageLogPage {
  items: MessageLog[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface MessageLogDetail {
  entry: MessageLog;
  snapshotHtml: string | null;
}

export interface MessageLogRepository {
  list(
    criteria: MessageLogCriteria,
    signal?: AbortSignal,
  ): Promise<MessageLogPage>;
  detail(id: string, signal?: AbortSignal): Promise<MessageLogDetail>;
  export(
    criteria: MessageLogCriteria,
    signal: AbortSignal,
  ): Promise<ArrayBuffer>;
}
