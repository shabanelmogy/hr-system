import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  StatusBadge,
  type SplitTreeNode,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { CostCenter } from '../../types/ledger-setup';

@Component({
  selector: 'erp-cost-center-tree-detail-panel',
  imports: [ActionButton, AppIcon, StatusBadge, UiTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cost-center-tree-detail-panel.html',
  styleUrl: './cost-center-tree-detail-panel.scss',
})
export class CostCenterTreeDetailPanel {
  private readonly locale = inject(LocalizationRuntime);

  readonly node = input.required<SplitTreeNode<CostCenter>>();
  readonly trail = input<readonly SplitTreeNode<CostCenter>[]>([]);
  readonly children = input<readonly SplitTreeNode<CostCenter>[]>([]);
  readonly parent = input<SplitTreeNode<CostCenter> | null>(null);
  readonly depth = input(1);
  readonly canCreate = input(false);
  readonly canEdit = input(false);
  readonly canArchive = input(false);
  readonly canRestore = input(false);

  readonly closed = output<void>();
  readonly selectNode = output<CostCenter>();
  readonly selectRoot = output<void>();
  readonly addChild = output<CostCenter>();
  readonly move = output<CostCenter>();
  readonly edit = output<CostCenter>();
  readonly archive = output<CostCenter>();
  readonly restore = output<CostCenter>();

  readonly isAr = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly isRtl = computed(() => this.locale.direction() === 'rtl');

  readonly primaryName = computed(() =>
    this.isAr() ? this.node().item.nameAr : this.node().item.nameEn,
  );
  readonly secondaryName = computed(() =>
    this.isAr() ? this.node().item.nameEn : this.node().item.nameAr,
  );

  localizedName(item: CostCenter): string {
    return this.isAr() ? item.nameAr : item.nameEn;
  }
}
