import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  output,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import { Stepper, StepperModule } from 'primeng/stepper';

export interface FormStep {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
}

@Component({
  selector: 'erp-step-form',
  imports: [NgTemplateOutlet, StepperModule],
  templateUrl: './step-form.html',
  styleUrl: './step-form.scss',
})
export class StepForm {
  readonly steps = input.required<readonly FormStep[]>();
  readonly activeStep = model('');
  readonly commitMode = input<'immediate' | 'external'>('immediate');
  readonly stepRequested = output<string>();
  readonly content = input.required<TemplateRef<{ $implicit: string; index: number }>>();

  private readonly widget = viewChild(Stepper);
  private readonly destroy = inject(DestroyRef);

  readonly activeId = computed(
    () =>
      this.steps().find((step) => step.id === this.activeStep())?.id ?? this.steps()[0]?.id ?? '',
  );
  readonly activeIndex = computed(() => {
    const index = this.steps().findIndex((step) => step.id === this.activeId());
    return index >= 0 ? index + 1 : 1;
  });

  readonly tokens = {
    step: {
      gap: '0.5rem',
      padding: '0.25rem 0',
      header: { gap: '0.5rem', padding: '0.25rem 0.375rem', borderRadius: '0.5rem' },
      number: {
        size: '1.75rem',
        fontSize: '0.8125rem',
        fontWeight: '700',
        background: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--muted-foreground)',
        activeBackground: 'var(--primary)',
        activeBorderColor: 'var(--primary)',
        activeColor: 'var(--primary-foreground)',
      },
      title: {
        fontSize: '0.875rem',
        fontWeight: '600',
        color: 'var(--muted-foreground)',
        activeColor: 'var(--primary)',
      },
    },
    separator: {
      size: '2px',
      background: 'var(--border)',
      activeBackground: 'var(--primary)',
    },
    steppanels: { padding: '0.75rem 0 0' },
    steppanel: { background: 'transparent', color: 'inherit', padding: '0' },
  };

  selectIndex(value: number | undefined): void {
    const target = typeof value === 'number' ? this.steps()[value - 1] : undefined;
    if (!target || target.disabled || target.id === this.activeId()) {
      return;
    }
    if (this.commitMode() === 'immediate') {
      this.activeStep.set(target.id);
      return;
    }
    this.stepRequested.emit(target.id);
    // PrimeNG writes its model before emitting; restore the committed step until owner approves.
    queueMicrotask(() => {
      if (!this.destroy.destroyed) {
        this.widget()?.value.set(this.activeIndex());
      }
    });
  }
}
