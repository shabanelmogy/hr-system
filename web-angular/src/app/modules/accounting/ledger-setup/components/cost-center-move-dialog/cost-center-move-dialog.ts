import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  buildSplitTree,
  DialogPanel,
  getSplitTreeDescendantIds,
  OptionSelect,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { CostCenter } from '../../types/ledger-setup';

@Component({
  selector: 'erp-cost-center-move-dialog',
  imports: [ActionButton, DialogPanel, OptionSelect, UiTextPipe],
  templateUrl: './cost-center-move-dialog.html',
  styleUrl: './cost-center-move-dialog.scss',
})
export class CostCenterMoveDialog {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly item = input<CostCenter | null>(null);
  readonly items = input<readonly CostCenter[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly confirmed = output<number | null>();
  readonly closed = output<void>();

  readonly targetParentId = signal('');

  readonly title = computed(() =>
    this.locale.translate(
      'organizationalStructure.costCenterTree.moveCostCenter',
      'hr-org-structure',
    ),
  );

  readonly parentOptions = computed(() => {
    const moving = this.item();
    const isAr = this.locale.language().toLowerCase().startsWith('ar');
    const excluded = new Set<number>();
    if (moving) {
      excluded.add(moving.id);
      const { byId } = buildSplitTree(this.items(), {
        getId: (x) => x.id,
        getParentId: (x) => x.parentCostCenterId,
        getCode: (x) => x.code,
        getName: (x) => x.nameEn,
      });
      for (const id of getSplitTreeDescendantIds(byId, moving.id)) {
        if (typeof id === 'number') excluded.add(id);
      }
    }
    return [
      {
        value: '',
        label: this.locale.translate(
          'organizationalStructure.costCenterTree.companyTopLevelCostCenter',
          'hr-org-structure',
        ),
      },
      ...this.items()
        .filter((candidate) => !candidate.isDeleted && !excluded.has(candidate.id))
        .map((candidate) => ({
          value: String(candidate.id),
          label: `${candidate.code} — ${isAr ? candidate.nameAr : candidate.nameEn}`,
        })),
    ];
  });

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.targetParentId.set(
        current && current.parentCostCenterId !== null ? String(current.parentCostCenterId) : '',
      );
    });
  }

  submit(): void {
    const raw = this.targetParentId().trim();
    this.confirmed.emit(raw ? Number(raw) : null);
  }
}
