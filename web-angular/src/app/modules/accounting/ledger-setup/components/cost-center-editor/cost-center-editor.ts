import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import {
  ActionButton,
  DialogPanel,
  OptionSelect,
  TextField,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { CostCenter, CostCenterLookup, CostCenterMutation } from '../../types/ledger-setup';

@Component({
  selector: 'erp-cost-center-editor',
  imports: [ActionButton, DialogPanel, OptionSelect, TextField, UiTextPipe],
  templateUrl: './cost-center-editor.html',
  styleUrl: './cost-center-editor.scss',
})
export class CostCenterEditor {
  private readonly locale = inject(LocalizationRuntime);

  readonly open = input.required<boolean>();
  readonly mode = input.required<'add' | 'edit' | 'view'>();
  readonly item = input<CostCenter | null>(null);
  readonly initialParentId = input<number | null>(null);
  readonly parents = input<readonly CostCenterLookup[]>([]);
  readonly pending = input(false);
  readonly error = input('');
  readonly submitted = output<CostCenterMutation>();
  readonly closed = output<void>();

  readonly code = signal('');
  readonly nameEn = signal('');
  readonly nameAr = signal('');
  readonly descriptionEn = signal('');
  readonly descriptionAr = signal('');
  readonly parentCostCenterId = signal('');
  readonly touched = signal(false);

  readonly readOnly = computed(() => this.mode() === 'view' || this.pending());
  readonly title = computed(() =>
    this.locale.translate('organizationalStructure.resources.cost-centers', 'hr-org-structure'),
  );
  readonly parentOptions = computed(() => {
    const isAr = this.locale.language().startsWith('ar');
    const currentId = this.item()?.id;
    return [
      {
        value: '',
        label: this.locale.translate(
          'organizationalStructure.costCenterTree.companyRoot',
          'hr-org-structure',
        ),
      },
      ...this.parents()
        .filter((p) => p.id !== currentId)
        .map((p) => ({
          value: String(p.id),
          label: `${p.code} — ${isAr ? p.nameAr : p.nameEn}`,
        })),
    ];
  });

  readonly requiredErrors = (val: string) =>
    this.touched() && !val.trim()
      ? [{ kind: 'required', message: this.locale.translate('validation.required') }]
      : [];

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const current = this.item();
      this.touched.set(false);
      this.code.set(current && this.mode() !== 'add' ? current.code : '');
      this.nameEn.set(current && this.mode() !== 'add' ? current.nameEn : '');
      this.nameAr.set(current && this.mode() !== 'add' ? current.nameAr : '');
      this.descriptionEn.set(current && this.mode() !== 'add' ? (current.descriptionEn ?? '') : '');
      this.descriptionAr.set(current && this.mode() !== 'add' ? (current.descriptionAr ?? '') : '');
      const initialParent = this.initialParentId();
      this.parentCostCenterId.set(
        this.mode() === 'add'
          ? initialParent !== null
            ? String(initialParent)
            : ''
          : current && current.parentCostCenterId !== null
            ? String(current.parentCostCenterId)
            : '',
      );
    });
  }

  save(): void {
    this.touched.set(true);
    if (!this.code().trim() || !this.nameEn().trim() || !this.nameAr().trim()) return;
    this.submitted.emit({
      code: this.code().trim().toUpperCase(),
      nameEn: this.nameEn().trim(),
      nameAr: this.nameAr().trim(),
      descriptionEn: this.descriptionEn().trim() || null,
      descriptionAr: this.descriptionAr().trim() || null,
      parentCostCenterId: this.parentCostCenterId() ? Number(this.parentCostCenterId()) : null,
    });
  }
}
