import * as z from 'zod/mini';

const pageMetaSchema = z.object({
  totalCount: z.int(),
  totalPages: z.int(),
  hasNext: z.boolean(),
});

export const attendanceDeviceSchema = z.object({
  id: z.int(),
  name: z.string(),
  providerId: z.string(),
  host: z.string(),
  port: z.int(),
  timeZoneId: z.string(),
  enabled: z.boolean(),
  lastSeenAtUtc: z.optional(z.nullable(z.string())),
  lastPullAtUtc: z.optional(z.nullable(z.string())),
  hasCredentials: z.boolean(),
  rowVersion: z.string(),
  branchId: z.optional(z.nullable(z.int())),
  branchNameEn: z.optional(z.nullable(z.string())),
  branchNameAr: z.optional(z.nullable(z.string())),
  connectionMode: z.optional(z.string()),
  attendanceAgentId: z.optional(z.nullable(z.string())),
  attendanceAgentName: z.optional(z.nullable(z.string())),
});
export type AttendanceDevice = z.infer<typeof attendanceDeviceSchema>;

export const attendanceDevicePageSchema = z.object({
  items: z.array(attendanceDeviceSchema),
  metaData: pageMetaSchema,
});
export type AttendanceDevicePage = z.infer<typeof attendanceDevicePageSchema>;

export const providerSchema = z.object({
  providerId: z.string(),
  displayName: z.string(),
  available: z.boolean(),
  configured: z.boolean(),
  supportsTestConnection: z.boolean(),
  supportsUsers: z.boolean(),
  supportsAttendance: z.boolean(),
  supportsDetection: z.boolean(),
  availabilityDetail: z.optional(z.nullable(z.string())),
});
export type AttendanceProvider = z.infer<typeof providerSchema>;

export const attendanceBranchSchema = z.object({
  id: z.int(),
  nameEn: z.string(),
  nameAr: z.string(),
  branchCode: z.string(),
});
export type AttendanceBranch = z.infer<typeof attendanceBranchSchema>;

export const attendanceAgentSchema = z.object({
  id: z.string(),
  name: z.string(),
  isActive: z.boolean(),
  lastSeenAtUtc: z.optional(z.nullable(z.string())),
  deviceCount: z.int(),
});
export type AttendanceAgent = z.infer<typeof attendanceAgentSchema>;

export const createdAgentSchema = z.object({
  agent: attendanceAgentSchema,
  enrollmentToken: z.string(),
  installConfiguration: z.object({
    agentId: z.string(),
    enrollmentToken: z.string(),
    hostedApiBaseUrl: z.string(),
    pollIntervalSeconds: z.int(),
  }),
});
export type CreatedAttendanceAgent = z.infer<typeof createdAgentSchema>;

export const deviceTestSchema = z.object({
  connected: z.boolean(),
  serialNumber: z.optional(z.nullable(z.string())),
  firmwareVersion: z.optional(z.nullable(z.string())),
  platform: z.optional(z.nullable(z.string())),
  sdkVersion: z.optional(z.nullable(z.string())),
  errorCode: z.optional(z.nullable(z.string())),
  message: z.optional(z.nullable(z.string())),
});
export type DeviceTestResult = z.infer<typeof deviceTestSchema>;

export const rawDeviceUserSchema = z.object({
  id: z.int(),
  deviceId: z.int(),
  deviceName: z.string(),
  externalCode: z.string(),
  name: z.optional(z.nullable(z.string())),
  pulledAtUtc: z.string(),
});
export type RawDeviceUser = z.infer<typeof rawDeviceUserSchema>;
export const rawDeviceUserPageSchema = z.object({
  items: z.array(rawDeviceUserSchema),
  metaData: pageMetaSchema,
});

export const rawAttendancePunchSchema = z.object({
  id: z.int(),
  deviceId: z.int(),
  deviceName: z.string(),
  externalCode: z.string(),
  name: z.optional(z.nullable(z.string())),
  occurredAtDeviceLocal: z.string(),
  occurredAtUtc: z.string(),
  verifyMode: z.int(),
  inOutMode: z.int(),
  workCode: z.int(),
  providerEventId: z.optional(z.nullable(z.string())),
  pulledAtUtc: z.string(),
});
export type RawAttendancePunch = z.infer<typeof rawAttendancePunchSchema>;
export const rawAttendancePunchPageSchema = z.object({
  items: z.array(rawAttendancePunchSchema),
  metaData: pageMetaSchema,
});

export const pullRunSchema = z.object({
  id: z.int(),
  deviceId: z.int(),
  operationType: z.string(),
  status: z.string(),
  operationId: z.string(),
  startedAtUtc: z.string(),
  finishedAtUtc: z.optional(z.nullable(z.string())),
  readCount: z.int(),
  insertedCount: z.int(),
  duplicateCount: z.int(),
  skippedCount: z.int(),
  errorCount: z.int(),
  error: z.optional(z.nullable(z.string())),
});
export type PullRun = z.infer<typeof pullRunSchema>;
export const pullRunPageSchema = z.object({
  items: z.array(pullRunSchema),
  metaData: pageMetaSchema,
});

export type AttendanceRawKind = 'users' | 'punches' | 'pull-runs';

export type AttendanceDeviceQuery = {
  pageNumber: number;
  pageSize: number;
  search: string;
};

export const initialDeviceQuery: AttendanceDeviceQuery = {
  pageNumber: 1,
  pageSize: 10,
  search: '',
};

export type AttendanceDeviceDraft = {
  name: string;
  providerId: string;
  host: string;
  port: string;
  timeZoneId: string;
  branchId: string;
  attendanceAgentId: string;
};

export const emptyDeviceDraft: AttendanceDeviceDraft = {
  name: '',
  providerId: 'zkteco-com',
  host: '',
  port: '4370',
  timeZoneId: 'UTC',
  branchId: '',
  attendanceAgentId: '',
};

export type CredentialsDraft = {
  commKey: string;
  password: string;
  token: string;
};

export const emptyCredentialsDraft: CredentialsDraft = {
  commKey: '',
  password: '',
  token: '',
};

export type AgentDraft = {
  name: string;
};

export const emptyAgentDraft: AgentDraft = { name: '' };

export function deviceToDraft(row: AttendanceDevice): AttendanceDeviceDraft {
  return {
    name: row.name,
    providerId: row.providerId,
    host: row.host,
    port: String(row.port),
    timeZoneId: row.timeZoneId,
    branchId: row.branchId != null ? String(row.branchId) : '',
    attendanceAgentId: row.attendanceAgentId ?? '',
  };
}

export function draftToDevicePayload(draft: AttendanceDeviceDraft) {
  return {
    name: draft.name.trim(),
    providerId: draft.providerId.trim(),
    host: draft.host.trim(),
    port: Number(draft.port.trim()) || 4370,
    timeZoneId: draft.timeZoneId.trim() || 'UTC',
    branchId: draft.branchId.trim() ? Number(draft.branchId.trim()) : null,
    connectionMode: 'tcp',
    attendanceAgentId: draft.attendanceAgentId.trim() || null,
  };
}
