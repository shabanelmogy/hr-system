import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  NumericField,
  OptionSelect,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { JobRequisition, LookupItem } from '../../types/recruitment';

@Component({
  selector: 'erp-opening-dialog',
  imports: [ActionButton, DialogPanel, NumericField, OptionSelect, UiTextPipe],
  templateUrl: './opening-dialog.html',
  styleUrl: './opening-dialog.scss',
})
export class OpeningDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly requisitions = input<readonly JobRequisition[]>([]);
  readonly positions = input<readonly LookupItem[]>([]);
  readonly branches = input<readonly LookupItem[]>([]);
  readonly departments = input<readonly LookupItem[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<Record<string, unknown>>();
  readonly closed = output<void>();

  readonly jobRequisitionId = signal('');
  readonly positionId = signal('');
  readonly branchId = signal('');
  readonly departmentId = signal('');
  readonly positionCount = signal('1');
  readonly employmentType = signal('1');
  readonly workArrangement = signal('1');

  readonly reqOptions = computed(() =>
    this.requisitions()
      .filter((r) => r.status === 3)
      .map((r) => ({ value: String(r.id), label: r.requisitionNumber })),
  );
  readonly positionOptions = computed(() => this.formatLookups(this.positions()));
  readonly branchOptions = computed(() => this.formatLookups(this.branches()));
  readonly deptOptions = computed(() => this.formatLookups(this.departments()));

  private formatLookups(list: readonly LookupItem[]) {
    const isAr = this.locale.language().startsWith('ar');
    return list.map((l) => ({
      value: String(l.id),
      label: l.code ? `${l.code} — ${isAr ? l.nameAr : l.nameEn}` : isAr ? l.nameAr : l.nameEn,
    }));
  }

  text(key: string): string {
    return this.locale.translate('recruitment.' + key, 'hr-recruitment');
  }

  save(): void {
    const count = Number(this.positionCount()) || 0;
    if (
      !this.jobRequisitionId() ||
      !this.positionId() ||
      !this.branchId() ||
      !this.departmentId() ||
      count <= 0
    ) {
      return;
    }
    this.submitted.emit({
      jobRequisitionId: Number(this.jobRequisitionId()),
      positionId: Number(this.positionId()),
      branchId: Number(this.branchId()),
      departmentId: Number(this.departmentId()),
      positionCount: count,
      employmentType: Number(this.employmentType()),
      workArrangement: Number(this.workArrangement()),
    });
  }
}
