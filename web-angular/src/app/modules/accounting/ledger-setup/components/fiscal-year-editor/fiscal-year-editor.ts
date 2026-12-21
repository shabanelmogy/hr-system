import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  isDevMode,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { UnsavedChanges } from '../../../../../shared/data/public-api';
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
import { fiscalIdentityError, sampleFiscalYear } from '../../utils/fiscal-year-draft';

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
  private readonly drafts = inject(UnsavedChanges);
  private readonly revision = signal(0);
  private readonly codeField = viewChild<TextField>('codeField');
  private readonly englishField = viewChild<TextField>('englishField');
  private readonly arabicField = viewChild<TextField>('arabicField');
  private readonly startField = viewChild<DateField>('startField');
  readonly development = isDevMode();
  private sampleYear = new Date().getFullYear();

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
  readonly unsaved = computed(() => {
    const saved = this.mode() === 'edit' ? this.item() : null;
    return (
      this.mode() !== 'view' &&
      (this.code() !== (saved?.code ?? '') ||
        this.nameEn() !== (saved?.nameEn ?? '') ||
        this.nameAr() !== (saved?.nameAr ?? '') ||
        this.startDate() !== (saved?.startDate ?? '') ||
        this.periodFrequency() !== String(saved?.periodFrequency ?? 1))
    );
  });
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
    const unregister = this.drafts.register({
      read: () => ({
        identity: 'fiscal-year:' + (this.item()?.id ?? 'new'),
        revision: this.revision(),
        active: this.open() && this.mode() !== 'view',
        unsaved: this.unsaved(),
        pending: this.pending(),
      }),
      invalidate: () => {
        if (this.open()) this.closed.emit();
      },
    });
    inject(DestroyRef).onDestroy(unregister);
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

  change(field: 'code' | 'nameAr' | 'nameEn' | 'periodFrequency', value: string): void {
    this[field].set(value);
    this.revision.update((n) => n + 1);
  }

  async requestClose(): Promise<void> {
    if (this.pending()) return;
    if (!this.unsaved() || (await this.drafts.request('fiscal-year:close'))) this.closed.emit();
  }

  generate(): void {
    if (!this.development || this.readOnly() || this.mode() !== 'add') return;
    const sample = sampleFiscalYear(++this.sampleYear);
    this.code.set(sample.code);
    this.nameEn.set(sample.nameEn);
    this.nameAr.set(sample.nameAr);
    this.periodFrequency.set(String(sample.periodFrequency));
    this.onStartDateChange(sample.startDate);
  }

  identityErrors(
    field: 'code' | 'nameEn' | 'nameAr',
  ): readonly { kind: string; message: string }[] {
    const key = fiscalIdentityError(field, this[field]());
    if (!this.identityTouched() || !key) return [];
    const message =
      key === 'code'
        ? this.text('validation.code')
        : this.locale.translate('validation.' + key, 'core', { count: 100 });
    return [{ kind: key, message }];
  }

  private validateIdentity(): boolean {
    this.identityTouched.set(true);
    const fields = { code: this.codeField, nameEn: this.englishField, nameAr: this.arabicField };
    for (const key of ['code', 'nameEn', 'nameAr'] as const) {
      if (this.identityErrors(key).length) {
        this.activeStep.set('identity');
        fields[key]()?.focus();
        return false;
      }
    }
    return true;
  }

  private validateSchedule(): boolean {
    this.scheduleTouched.set(true);
    if (this.isScheduleValid()) return true;
    this.activeStep.set('schedule');
    this.startField()?.focus();
    return false;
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
    this.revision.update((n) => n + 1);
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
    if (!this.validateIdentity()) return;
    if (targetIndex === 2 && !this.validateSchedule()) return;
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
    if (this.readOnly() || !this.validateIdentity() || !this.validateSchedule()) return;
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
