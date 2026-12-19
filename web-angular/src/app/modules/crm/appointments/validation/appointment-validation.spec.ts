import { TestBed } from '@angular/core/testing';
import { createAppointmentForm } from './appointment-validation';

describe('createAppointmentForm', () => {
  it('validates title length, time order, and all-day end date rules', () => {
    TestBed.runInInjectionContext(() => {
      const form = createAppointmentForm();
      form().reset({
        text: 'Hi',
        isAllDay: false,
        startDate: '2026-12-10',
        startTime: '11:00',
        endDate: '2026-12-10',
        endTime: '10:00',
      });
      expect(form().valid()).toBe(false);
      expect(
        form
          .text()
          .errors()
          .some((e) => e.kind === 'minlength'),
      ).toBe(true);
      expect(
        form
          .endTime()
          .errors()
          .some((e) => e.kind === 'endAfterStart'),
      ).toBe(true);

      form().reset({
        text: 'All day event',
        isAllDay: true,
        startDate: '2026-12-10',
        startTime: '00:00',
        endDate: '2026-12-09',
        endTime: '00:00',
      });
      expect(
        form
          .endDate()
          .errors()
          .some((e) => e.kind === 'allDayEnd'),
      ).toBe(true);

      form().reset({
        text: 'All day event',
        isAllDay: true,
        startDate: '2026-12-10',
        startTime: '00:00',
        endDate: '2026-12-10',
        endTime: '00:00',
      });
      expect(form().valid()).toBe(true);
    });
  });
});
