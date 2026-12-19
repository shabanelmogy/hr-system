import * as z from 'zod/mini';

export const appointmentSchema = z.object({
  id: z.int(),
  start: z.string(),
  end: z.string(),
  text: z.string(),
  isAllDay: z.boolean(),
});

export const appointmentListSchema = z.array(appointmentSchema);

export type Appointment = z.infer<typeof appointmentSchema>;

export type AppointmentRange = {
  start: string;
  end: string;
};

export type AppointmentDraft = {
  text: string;
  isAllDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

export type AppointmentPayload = {
  start: string;
  end: string;
  text: string;
  isAllDay: boolean;
};

export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toLocalDateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalTimeOnly(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function emptyAppointmentDraft(anchor: Date = new Date()): AppointmentDraft {
  const dateOnly = toLocalDateOnly(anchor);
  return {
    text: '',
    isAllDay: false,
    startDate: dateOnly,
    startTime: '09:00',
    endDate: dateOnly,
    endTime: '10:00',
  };
}

export function parseAppointment(value: unknown): Appointment {
  return appointmentSchema.parse(value);
}

export function parseAppointments(value: unknown): readonly Appointment[] {
  return appointmentListSchema.parse(value);
}

export function monthAnchor(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function shiftMonth(anchor: Date, delta: number): Date {
  return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1);
}

export function monthRange(anchor: Date): AppointmentRange {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function appointmentToDraft(row: Appointment): AppointmentDraft {
  const start = new Date(row.start);
  const end = new Date(row.end);
  return {
    text: row.text,
    isAllDay: row.isAllDay,
    startDate: Number.isNaN(start.getTime()) ? '' : toLocalDateOnly(start),
    startTime: Number.isNaN(start.getTime()) ? '09:00' : toLocalTimeOnly(start),
    endDate: Number.isNaN(end.getTime()) ? '' : toLocalDateOnly(end),
    endTime: Number.isNaN(end.getTime()) ? '10:00' : toLocalTimeOnly(end),
  };
}

function combineDateTime(dateOnly: string, timeOnly: string): Date {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const [hours, minutes] = timeOnly.split(':').map(Number);
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0, 0, 0);
}

export function draftToAppointmentPayload(draft: AppointmentDraft): AppointmentPayload {
  const start = draft.isAllDay
    ? combineDateTime(draft.startDate, '00:00')
    : combineDateTime(draft.startDate, draft.startTime);
  const end = draft.isAllDay
    ? new Date(combineDateTime(draft.endDate, '23:59').getTime() + 59_999)
    : combineDateTime(draft.endDate, draft.endTime);
  return {
    text: draft.text.trim(),
    isAllDay: draft.isAllDay,
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

export function formatAppointmentBoundary(iso: string, isAllDay: boolean, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(
    locale,
    isAllDay
      ? { year: 'numeric', month: 'short', day: 'numeric' }
      : { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
  ).format(date);
}

export function formatMonthLabel(anchor: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(anchor);
}
