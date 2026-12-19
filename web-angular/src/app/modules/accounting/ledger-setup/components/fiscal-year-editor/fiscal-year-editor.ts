import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  DateField,
  DialogPanel,
  FeedbackState,
  OptionSelect,
  StatusBadge,
  StepForm,
  TextField,
  type FormStep,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { FiscalYearDetail, FiscalYearMutation } from '../../types/ledger-setup';
import { ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';
import { buildFiscalPeriodPreview, endOfFiscalYear } from '../../utils/fiscal-period-preview';

type FiscalYearStep = 'identity' | 'schedule' | 'periods';

interface PeriodDisplayRow {
  readonly key: string;
  readonly sequence: number;
  readonly code: string;
  readonly label: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: number | null;
}

@Component({
  selector: 'erp-fiscal-year-editor',
  imports: [
    ActionButton,
    AppIcon,
    DateField,
    DialogPanel,
    FeedbackState,
    OptionSelect,
    StatusBadge,
    StepForm,
    TextField,
    UiTextPipe,
  ],
  templateUrl: './fiscal-year-editor.html',
  styleUrl: './fiscal-year-editor.scss',
})
export class FiscalYearEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<FiscalYearDetail | null>(null);
  readonly loadingDetail = input(false);
  readonly detailError = input('');
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<FiscalYearMutation>();
  readonly retryDetail = output<void>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly startDate = signal('');
  readonly endDate = signal('');
  readonly periodFrequency = signal('1');
  readonly identityTouched = signal(false);
  readonly scheduleTouched = signal(false);
  readonly activeStep = signal<FiscalYearStep>('identity');

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly isArabic = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly readOnly = computed(
    () => this.mode() === 'view' || this.pending() || this.loadingDetail(),
  );
  readonly title = computed(() =>
    this.text(
      this.mode() === 'add'
        ? 'form.addTitle'
        : this.mode() === 'edit'
          ? 'form.editTitle'
          : 'form.viewTitle',
    ),
  );
  readonly frequencyOptions = computed(() => [
    { value: '1', label: this.text('frequency.monthly') },
    { value: '2', label: this.text('frequency.quarterly') },
  ]);
  readonly selectedFrequencyLabel = computed(
    () =>
      this.frequencyOptions().find((option) => option.value === this.periodFrequency())?.label ??
      this.text('frequency.monthly'),
  );
  readonly isIdentityValid = computed(() =>
    Boolean(this.code().trim() && this.nameEn().trim() && this.nameAr().trim()),
  );
  readonly isScheduleValid = computed(() =>
    Boolean(this.startDate().trim() && this.endDate().trim()),
  );
  readonly stepIndex = computed(() =>
    this.activeStep() === 'identity' ? 0 : this.activeStep() === 'schedule' ? 1 : 2,
  );
  readonly steps = computed<readonly FormStep[]>(() => {
    const count = this.previewPeriods().length;
    const editorCopy = this.copy().fiscalYearEditor;
    return [
      { id: 'identity', label: editorCopy.stepIdentity },
      { id: 'schedule', label: editorCopy.stepSchedule },
      {
        id: 'periods',
        label: count > 0 ? `${editorCopy.stepPeriods} (${count})` : editorCopy.stepPeriods,
      },
    ];
  });

  readonly previewPeriods = computed<readonly PeriodDisplayRow[]>(() => {
    const isAr = this.isArabic();
    const detail = this.item();
    if (this.mode() === 'view' && detail && detail.periods.length > 0) {
      return detail.periods.map((period) => ({
        key: String(period.id),
        sequence: period.sequence,
        code: period.code,
        label: isAr ? period.nameAr : period.nameEn,
        startDate: period.startDate,
        endDate: period.endDate,
        status: period.status,
      }));
    }
    const freq = Number(this.periodFrequency()) === 2 ? 2 : 1;
    return buildFiscalPeriodPreview(this.code(), this.startDate(), freq).map((period) => ({
      key: `${period.sequence}:${period.code}`,
      sequence: period.sequence,
      code: period.code,
      label: this.locale.translate('fiscalYears.periods.item', 'accounting', {
        sequence: period.sequence,
      }),
      startDate: period.startDate,
      endDate: period.endDate,
      status: null,
    }));
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.identityTouched.set(false);
      this.scheduleTouched.set(false);
      this.activeStep.set('identity');
      this.code.set(current && this.mode() !== 'add' ? current.code : '');
      this.nameEn.set(current && this.mode() !== 'add' ? current.nameEn : '');
      this.nameAr.set(current && this.mode() !== 'add' ? current.nameAr : '');
      this.startDate.set(current && this.mode() !== 'add' ? current.startDate : '');
      this.endDate.set(current && this.mode() !== 'add' ? current.endDate : '');
      this.periodFrequency.set(
        current && this.mode() !== 'add' ? String(current.periodFrequency) : '1',
      );
    });
  }

  text(key: string): string {
    return this.locale.translate('fiscalYears.' + key, 'accounting');
  }

  fieldErrors(val: string, touched: boolean): readonly { kind: string; message: string }[] {
    return touched && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];
  }

  periodStatusKey(status: number): string {
    if (status === 2) return 'open';
    if (status === 3) return 'closing';
    if (status === 4) return 'closed';
    if (status === 5) return 'locked';
    return 'draft';
  }

  periodStatusAccent(status: number): string {
    if (status === 2) return 'var(--success)';
    if (status === 3) return 'var(--warning)';
    if (status === 4) return 'var(--destructive)';
    if (status === 5) return 'var(--muted-foreground)';
    return 'var(--primary)';
  }

  onStartDateChange(value: string): void {
    this.startDate.set(value);
    if (this.mode() !== 'view') {
      this.endDate.set(endOfFiscalYear(value));
    }
  }

  requestStep(stepId: string): void {
    if (stepId !== 'identity' && stepId !== 'schedule' && stepId !== 'periods') {
      return;
    }
    const targetIndex = stepId === 'identity' ? 0 : stepId === 'schedule' ? 1 : 2;
    if (this.mode() === 'view' || targetIndex <= this.stepIndex()) {
      this.activeStep.set(stepId);
      return;
    }
    if (!this.isIdentityValid()) {
      this.identityTouched.set(true);
      this.activeStep.set('identity');
      return;
    }
    if (targetIndex === 2 && !this.isScheduleValid()) {
      this.scheduleTouched.set(true);
      this.activeStep.set('schedule');
      return;
    }
    this.activeStep.set(stepId);
  }

  nextStep(): void {
    if (this.activeStep() === 'identity') {
      this.requestStep('schedule');
    } else if (this.activeStep() === 'schedule') {
      this.requestStep('periods');
    }
  }

  previousStep(): void {
    if (this.activeStep() === 'periods') {
      this.activeStep.set('schedule');
    } else if (this.activeStep() === 'schedule') {
      this.activeStep.set('identity');
    }
  }

  save(): void {
    this.identityTouched.set(true);
    if (!this.isIdentityValid()) {
      this.activeStep.set('identity');
      return;
    }
    this.scheduleTouched.set(true);
    if (!this.isScheduleValid()) {
      this.activeStep.set('schedule');
      return;
    }
    this.submitted.emit({
      code: this.code().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      startDate: this.startDate().trim(),
      endDate: this.endDate().trim(),
      periodFrequency: Number(this.periodFrequency()) === 2 ? 2 : 1,
    });
  }
}
