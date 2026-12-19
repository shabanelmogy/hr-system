import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAppTheme } from '../../../../../theme/public-api';
import { StepForm, type FormStep } from './step-form';

@Component({ imports: [StepForm], templateUrl: './step-form.spec.host.html' })
class StepFormHost {
  readonly active = signal('identity');
  readonly requested = signal('');
  readonly mode = signal<'immediate' | 'external'>('immediate');
  readonly steps: readonly FormStep[] = [
    { id: 'identity', label: 'Identity' },
    { id: 'schedule', label: 'Calendar' },
    { id: 'periods', label: 'Periods' },
  ];
}

describe('StepForm', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('switches steps immediately in immediate mode', async () => {
    TestBed.configureTestingModule({ providers: [provideAppTheme()] });
    const fixture = TestBed.createComponent(StepFormHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const stepButtons = root.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    expect(stepButtons).toHaveLength(3);
    stepButtons[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.active()).toBe('schedule');
    expect(root.querySelector('[data-testid="step-panel-schedule"]')?.textContent).toContain(
      'Step 2: schedule',
    );
  });

  it('keeps the committed step in external mode until the owner accepts', async () => {
    TestBed.configureTestingModule({ providers: [provideAppTheme()] });
    const fixture = TestBed.createComponent(StepFormHost);
    fixture.componentInstance.mode.set('external');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const stepButtons = root.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    stepButtons[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.requested()).toBe('schedule');
    expect(fixture.componentInstance.active()).toBe('identity');
    expect(stepButtons[0]?.closest('[data-p-active]')?.getAttribute('data-p-active')).toBe('true');

    fixture.componentInstance.active.set('schedule');
    await fixture.whenStable();
    expect(stepButtons[1]?.closest('[data-p-active]')?.getAttribute('data-p-active')).toBe('true');
  });
});
