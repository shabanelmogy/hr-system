import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import {
  ActionButton,
  AppIcon,
  FeedbackState,
  StatusBadge,
  type SplitTreeNode,
} from '../../../../../shared/ui/public-api';
import { LocalizationRuntime, UiTextPipe } from '../../../../../platform/localization/public-api';
import type { AccountItem, AccountType, Currency } from '../../types/ledger-setup';
import { accountTypeAccent, ledgerSetupSliceCopy } from '../../types/ledger-setup-copy';

export interface FlatAccountNode {
  readonly id: number;
  readonly parentAccountId: number | null;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly accountType: AccountType;
  readonly allowPosting: boolean;
}

@Component({
  selector: 'erp-account-tree-detail-panel',
  imports: [ActionButton, AppIcon, FeedbackState, StatusBadge, UiTextPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-tree-detail-panel.html',
  styleUrl: './account-tree-detail-panel.scss',
})
export class AccountTreeDetailPanel {
  private readonly locale = inject(LocalizationRuntime);

  readonly node = input.required<SplitTreeNode<FlatAccountNode>>();
  readonly detail = input<AccountItem | null>(null);
  readonly loading = input(false);
  readonly error = input('');
  readonly trail = input<readonly SplitTreeNode<FlatAccountNode>[]>([]);
  readonly children = input<readonly SplitTreeNode<FlatAccountNode>[]>([]);
  readonly parent = input<SplitTreeNode<FlatAccountNode> | null>(null);
  readonly depth = input(1);
  readonly currencies = input<readonly Currency[]>([]);
  readonly canCreate = input(false);
  readonly canEdit = input(false);
  readonly canArchive = input(false);
  readonly canRestore = input(false);

  readonly closed = output<void>();
  readonly selectNode = output<FlatAccountNode>();
  readonly selectRoot = output<void>();
  readonly retry = output<void>();
  readonly addChild = output<number>();
  readonly edit = output<number>();
  readonly archive = output<number>();
  readonly restore = output<number>();

  readonly copy = computed(() => ledgerSetupSliceCopy(this.locale.language()));
  readonly typeAccent = computed(() => accountTypeAccent(this.node().item.accountType));
  readonly isAr = computed(() => this.locale.language().toLowerCase().startsWith('ar'));
  readonly isRtl = computed(() => this.locale.direction() === 'rtl');

  readonly primaryName = computed(() => {
    const item = this.detail() ?? this.node().item;
    return this.isAr() ? item.nameAr : item.nameEn;
  });

  readonly secondaryName = computed(() => {
    const item = this.detail() ?? this.node().item;
    return this.isAr() ? item.nameEn : item.nameAr;
  });

  readonly isDeleted = computed(() => this.detail()?.isDeleted ?? false);

  readonly manualPostingKey = computed(() => {
    const policy = this.detail()?.manualPostingPolicy ?? 1;
    return policy === 1
      ? 'ledgerSetup.enums.manualPosting.allowed'
      : policy === 2
        ? 'ledgerSetup.enums.manualPosting.restricted'
        : 'ledgerSetup.enums.manualPosting.blocked';
  });

  readonly currencyPolicyKey = computed(() => {
    const policy = this.detail()?.currencyPolicy ?? 1;
    return policy === 1
      ? 'ledgerSetup.enums.currencyPolicy.any'
      : policy === 2
        ? 'ledgerSetup.enums.currencyPolicy.functionalOnly'
        : 'ledgerSetup.enums.currencyPolicy.specificCurrency';
  });

  readonly specificCurrencyLabel = computed(() => {
    const currencyId = this.detail()?.specificCurrencyId;
    if (!currencyId) return null;
    const match = this.currencies().find((c) => c.id === currencyId);
    if (!match) return null;
    return `${match.currencyCode} — ${this.isAr() ? match.nameAr : match.nameEn}`;
  });

  localizedName(item: FlatAccountNode): string {
    return this.isAr() ? item.nameAr : item.nameEn;
  }
}
