import { z } from "zod";
import { apiService } from "@/src/core/api";
import {
  statuses,
  templates,
  type MessageLogRepository,
} from "../../domain/message-log";
import { messageLogEndpoints as endpoints } from "./message-log-endpoints";

const idSchema = z.string().uuid();
const row = z.object({
  id: idSchema,
  startedOnUtc: z.string().datetime(),
  completedOnUtc: z.string().datetime().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
  type: z.literal("email"),
  templateId: z.enum(templates),
  language: z.enum(["en", "ar"]),
  recipient: z.string().max(320),
  subject: z.string().max(512),
  status: z.enum(statuses),
  phase: z.enum([
    "configuration",
    "render",
    "connect",
    "authenticate",
    "send",
    "accepted",
    "disconnect",
  ]),
  cause: z
    .enum([
      "disabled",
      "configuration",
      "content",
      "connection",
      "authentication",
      "rejected",
      "cancelled",
      "communication",
      "unknown",
    ])
    .nullable(),
  smtpStatusCode: z.number().int().min(100).max(599).nullable(),
  correlationId: z.string().nullable(),
  snapshotTruncated: z.boolean(),
});
const pageSchema = z.object({
  items: z.array(row),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
});
const detailSchema = z.object({
  entry: row,
  snapshotHtml: z.string().max(65536).nullable(),
});

export const messageLogRemote: MessageLogRepository = {
  async list(criteria, signal) {
    const page = pageSchema.parse(
      await apiService.get<unknown>(endpoints.list, {
        params: { ...criteria },
        signal,
      }),
    );
    if (
      page.page !== criteria.page ||
      page.pageSize !== criteria.pageSize ||
      page.items.length > Math.min(page.totalCount, page.pageSize) ||
      new Set(page.items.map((item) => item.id.toLowerCase())).size !==
        page.items.length
    )
      throw Error("Invalid message history page");
    return page;
  },
  async detail(id, signal) {
    const detail = detailSchema.parse(
      await apiService.get<unknown>(endpoints.detail(idSchema.parse(id)), {
        signal,
      }),
    );
    if (detail.entry.id.toLowerCase() !== id.toLowerCase())
      throw Error("Unexpected message history identifier");
    return detail;
  },
  async export(criteria, signal) {
    const body = await apiService.get<unknown>(endpoints.export, {
      params: { ...criteria },
      responseType: "arraybuffer",
      signal,
    });
    if (!(body instanceof ArrayBuffer) || body.byteLength < 4)
      throw Error("Invalid message history file");
    const bytes = new Uint8Array(body);
    if (bytes[0] !== 80 || bytes[1] !== 75)
      throw Error("Invalid XLSX signature");
    return body;
  },
};
