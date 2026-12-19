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
  BudgetSourcePlan,
  WorkforceBudgetDetail,
  WorkforceBudgetLine,
  WorkforceBudgetMutation,
} from '../../types/workforce-planning';

@Component({
  selector: 'erp-workforce-budget-editor',
  imports: [ActionButton, DialogPanel, NumericField, OptionSelect, TextField, UiTextPipe],
  templateUrl: './workforce-budget-editor.html',
  styleUrl: './workforce-budget-editor.scss',
})
export class WorkforceBudgetEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<WorkforceBudgetDetail | null>(null);
  readonly sourcePlans = input<readonly BudgetSourcePlan[]>([]);
  readonly pending = input<boolean>(false);
  readonly error = input<string>('');
  readonly submitted = output<WorkforceBudgetMutation>();
  readonly closed = output<void>();

  readonly budgetCode = signal('');
  readonly workforcePlanId = signal('');
  readonly currencyCode = signal('EGP');
  readonly lines = signal<readonly WorkforceBudgetLine[]>([]);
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
  readonly planOptions = computed(() => {
    const isAr = this.locale.language().startsWith('ar');
    return this.sourcePlans().map((p) => ({
      value: String(p.id),
      label: `${p.planCode} — ${isAr ? p.titleAr : p.titleEn}`,
    }));
  });

  readonly codeError = computed(() =>
    this.touched() && !this.budgetCode().trim() ? this.text('validation.budgetCode') : '',
  );
  readonly planError = computed(() =>
    this.touched() && Number(this.workforcePlanId()) <= 0 ? this.text('validation.plan') : '',
  );
  readonly currencyError = computed(() =>
    this.touched() && !/^[A-Za-z]{3}$/.test(this.currencyCode().trim())
      ? this.text('validation.currency')
      : '',
  );

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      if (current && this.mode() !== 'add') {
        this.budgetCode.set(current.budgetCode);
        this.workforcePlanId.set(String(current.workforcePlanId));
        this.currencyCode.set(current.currencyCode);
        this.lines.set(current.lines);
      } else {
        this.budgetCode.set('');
        this.workforcePlanId.set('');
        this.currencyCode.set('EGP');
        this.lines.set([]);
      }
    });
  }

  text(key: string): string {
    return this.locale.translate('workforceBudget.' + key, 'hr-workforce');
  }

  selectPlan(planId: string): void {
    this.workforcePlanId.set(planId);
    const plan = this.sourcePlans().find((p) => String(p.id) === planId);
    if (!plan) {
      this.lines.set([]);
      return;
    }
    this.lines.set(
      plan.lines.map((line) => ({
        workforcePlanLineId: line.id,
        authorizedHeadcount: line.plannedHiringSlots,
        allocatedSalaryBudget: 0,
        allocatedRecruitmentBudget: 0,
        periodAllocations: line.periodTargets.map((t) => ({
          fiscalPeriodId: t.fiscalPeriodId,
          targetHeadcount: t.newHireSlots + t.replacementSlots,
          allocatedSalaryCost: 0,
          allocatedRecruitmentCost: 0,
        })),
      })),
    );
  }

  updateLine(index: number, patch: Partial<WorkforceBudgetLine>): void {
    this.lines.update((list) =>
      list.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  updateAllocation(
    lineIndex: number,
    allocIndex: number,
    patch: Partial<WorkforceBudgetLine['periodAllocations'][number]>,
  ): void {
    this.lines.update((list) =>
      list.map((line, i) =>
        i === lineIndex
          ? {
              ...line,
              periodAllocations: line.periodAllocations.map((a, j) =>
                j === allocIndex ? { ...a, ...patch } : a,
              ),
            }
          : line,
      ),
    );
  }

  save(): void {
    this.touched.set(true);
    const planId = Number(this.workforcePlanId());
    if (
      !this.budgetCode().trim() ||
      planId <= 0 ||
      !/^[A-Za-z]{3}$/.test(this.currencyCode().trim()) ||
      this.lines().length === 0
    ) {
      return;
    }
    this.submitted.emit({
      budgetCode: this.budgetCode().trim(),
      workforcePlanId: planId,
      currencyCode: this.currencyCode().trim().toUpperCase(),
      lines: this.lines(),
    });
  }
}
