import { signal } from '@angular/core';
import {
  form,
  MAX_LENGTH,
  metadata,
  REQUIRED,
  validate,
  type FormOptions,
} from '@angular/forms/signals';
import { isDateOnly } from '../../../../shared/ui/public-api';
import { emptyAppointmentDraft, timePattern, type AppointmentDraft } from '../types/appointment';

export function createAppointmentForm(options: FormOptions<AppointmentDraft> = {}) {
  return form(
    signal<AppointmentDraft>(emptyAppointmentDraft()),
    (path) => {
      metadata(path.text, REQUIRED, () => true);
      metadata(path.text, MAX_LENGTH, () => 200);
      metadata(path.startDate, REQUIRED, () => true);
      metadata(path.endDate, REQUIRED, () => true);
      metadata(path.startTime, MAX_LENGTH, () => 5);
      metadata(path.endTime, MAX_LENGTH, () => 5);

      validate(path.text, ({ value }) => {
        const text = value().trim();
        if (!text) return { kind: 'required' };
        if (text.length < 3) return { kind: 'minlength', requiredLength: 3 };
        if (text.length > 200) return { kind: 'maxlength', requiredLength: 200 };
        return undefined;
      });

      validate(path.startDate, ({ value }) => {
        const date = value().trim();
        if (!date) return { kind: 'required' };
        return isDateOnly(date) ? undefined : { kind: 'date' };
      });

      validate(path.endDate, (context) => {
        const endDate = context.value().trim();
        if (!endDate) return { kind: 'required' };
        if (!isDateOnly(endDate)) return { kind: 'date' };
        const startDate = context.valueOf(path.startDate).trim();
        if (!isDateOnly(startDate)) return undefined;
        if (endDate < startDate) {
          return context.valueOf(path.isAllDay) ? { kind: 'allDayEnd' } : { kind: 'endAfterStart' };
        }
        return undefined;
      });

      validate(path.startTime, (context) => {
        if (context.valueOf(path.isAllDay)) return undefined;
        const time = context.value().trim();
        if (!time) return { kind: 'required' };
        return timePattern.test(time) ? undefined : { kind: 'invalidTime' };
      });

      validate(path.endTime, (context) => {
        if (context.valueOf(path.isAllDay)) return undefined;
        const endTime = context.value().trim();
        if (!endTime) return { kind: 'required' };
        if (!timePattern.test(endTime)) return { kind: 'invalidTime' };
        const startDate = context.valueOf(path.startDate).trim();
        const endDate = context.valueOf(path.endDate).trim();
        const startTime = context.valueOf(path.startTime).trim();
        if (
          isDateOnly(startDate) &&
          isDateOnly(endDate) &&
          startDate === endDate &&
          timePattern.test(startTime) &&
          endTime <= startTime
        ) {
          return { kind: 'endAfterStart' };
        }
        return undefined;
      });
    },
    options,
  );
}
