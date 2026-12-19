import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  NumericField,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type {
  LookupOption,
  WorkforcePlanDetail,
  WorkforcePlanLine,
  WorkforcePlanMutation,
} from '../../types/workforce-planning';

interface EditablePeriod {
  fiscalPeriodId: number;
  newHireSlots: number;
  replacementSlots: number;
}

interface EditableLine {
  positionId: string;
  targetBranchId: string;
  newHireSlots: number;
  replacementSlots: number;
  justification: string;
  periodTargets: EditablePeriod[];
}

const emptyLine = (): EditableLine => ({
  positionId: '',
  targetBranchId: '',
  newHireSlots: 1,
  replacementSlots: 0,
  justification: '',
  periodTargets: [{ fiscalPeriodId: 1, newHireSlots: 1, replacementSlots: 0 }],
});

@Component({
  selector: 'erp-workforce-plan-editor',
  imports: [ActionButton, DialogPanel, NumericField, OptionSelect, TextField, UiTextPipe],
  templateUrl: './workforce-plan-editor.html',
  styleUrl: './workforce-plan-editor.scss',
})
export class WorkforcePlanEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<WorkforcePlanDetail | null>(null);
  readonly fiscalYears = input<readonly LookupOption[]>([]);
  readonly positions = input<readonly LookupOption[]>([]);
  readonly branches = input<readonly LookupOption[]>([]);
  readonly pending = input<boolean>(false);
  readonly error = input<string>('');
  readonly submitted = output<WorkforcePlanMutation>();
  readonly closed = output<void>();

  readonly planCode = signal('');
  readonly fiscalYearId = signal('');
  readonly titleEn = signal('');
  readonly titleAr = signal('');
  readonly description = signal('');
  readonly lines = signal<readonly EditableLine[]>([emptyLine()]);
  readonly touched = signal(false);

  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly editing = computed(() => this.mode() === 'edit');
  readonly title = computed(() =>
    this.text(
      this.mode() === 'add'
        ? 'form.addTitle'
        : this.mode() === 'edit'
          ? 'form.editTitle'
          : 'form.viewTitle',
    ),
  );

  readonly fiscalOptions = computed(() => this.formatLookups(this.fiscalYears()));
  readonly positionOptions = computed(() => this.formatLookups(this.positions()));
  readonly branchOptions = computed(() => [
    { value: '', label: this.locale.translate('envelopes.companyWide', 'hr-workforce') },
    ...this.formatLookups(this.branches()),
  ]);

  readonly codeError = computed(() =>
    this.touched() && !this.planCode().trim() ? this.text('validation.planCode') : '',
  );
  readonly fiscalYearError = computed(() =>
    this.touched() && Number(this.fiscalYearId()) <= 0 ? this.text('validation.fiscalYear') : '',
  );
  readonly titleEnError = computed(() =>
    this.touched() && this.titleEn().trim().length < 2 ? this.text('validation.title') : '',
  );
  readonly titleArError = computed(() =>
    this.touched() && this.titleAr().trim().length < 2 ? this.text('validation.title') : '',
  );
  readonly linesError = computed(() => {
    if (!this.touched()) return '';
    const current = this.lines();
    if (current.length === 0) return this.text('validation.lines');
    if (current.some((l) => Number(l.positionId) <= 0)) return this.text('validation.position');
    return '';
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      if (current && this.mode() !== 'add') {
        this.planCode.set(current.planCode);
        this.fiscalYearId.set(String(current.fiscalYearId));
        this.titleEn.set(current.titleEn);
        this.titleAr.set(current.titleAr);
        this.description.set(current.description ?? '');
        this.lines.set(
          current.lines.length > 0
            ? current.lines.map((line) => ({
                positionId: String(line.positionId),
                targetBranchId: line.targetBranchId != null ? String(line.targetBranchId) : '',
                newHireSlots: line.newHireSlots,
                replacementSlots: line.replacementSlots,
                justification: line.justification ?? '',
                periodTargets: line.periodTargets.map((t) => ({
                  fiscalPeriodId: t.fiscalPeriodId,
                  newHireSlots: t.newHireSlots,
                  replacementSlots: t.replacementSlots,
                })),
              }))
            : [emptyLine()],
        );
      } else {
        this.planCode.set('');
        this.fiscalYearId.set('');
        this.titleEn.set('');
        this.titleAr.set('');
        this.description.set('');
        this.lines.set([emptyLine()]);
      }
    });
  }

  private formatLookups(list: readonly LookupOption[]) {
    const isAr = this.locale.language().startsWith('ar');
    return list.map((o) => ({
      value: String(o.id),
      label: o.code ? `${o.code} — ${isAr ? o.nameAr : o.nameEn}` : isAr ? o.nameAr : o.nameEn,
    }));
  }

  text(key: string): string {
    return this.locale.translate('workforcePlanning.' + key, 'hr-workforce');
  }

  addLine(): void {
    this.lines.update((list) => [...list, emptyLine()]);
  }

  removeLine(index: number): void {
    this.lines.update((list) => list.filter((_, i) => i !== index));
  }

  updateLine(index: number, patch: Partial<EditableLine>): void {
    this.lines.update((list) =>
      list.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  addPeriod(lineIndex: number): void {
    this.lines.update((list) =>
      list.map((line, i) =>
        i === lineIndex
          ? {
              ...line,
              periodTargets: [
                ...line.periodTargets,
                {
                  fiscalPeriodId: line.periodTargets.length + 1,
                  newHireSlots: 0,
                  replacementSlots: 0,
                },
              ],
            }
          : line,
      ),
    );
  }

  updatePeriod(lineIndex: number, periodIndex: number, patch: Partial<EditablePeriod>): void {
    this.lines.update((list) =>
      list.map((line, i) =>
        i === lineIndex
          ? {
              ...line,
              periodTargets: line.periodTargets.map((p, j) =>
                j === periodIndex ? { ...p, ...patch } : p,
              ),
            }
          : line,
      ),
    );
  }

  save(): void {
    this.touched.set(true);
    const fyId = Number(this.fiscalYearId());
    if (
      !this.planCode().trim() ||
      fyId <= 0 ||
      this.titleEn().trim().length < 2 ||
      this.titleAr().trim().length < 2 ||
      this.lines().length === 0 ||
      this.lines().some((l) => Number(l.positionId) <= 0)
    ) {
      return;
    }
    const payloadLines: WorkforcePlanLine[] = this.lines().map((l) => ({
      positionId: Number(l.positionId),
      targetBranchId: l.targetBranchId ? Number(l.targetBranchId) : null,
      newHireSlots: l.newHireSlots,
      replacementSlots: l.replacementSlots,
      justification: l.justification.trim() || null,
      periodTargets: l.periodTargets,
    }));
    this.submitted.emit({
      planCode: this.planCode().trim(),
      fiscalYearId: fyId,
      titleEn: this.titleEn().trim(),
      titleAr: this.titleAr().trim(),
      description: this.description().trim() || null,
      lines: payloadLines,
    });
  }
}
