import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { UI_LOCALIZATION, UiTextPipe } from '../../../localization/public-api';
import { ActionButton } from '../../buttons/public-api';
import { FeedbackState } from '../../feedback/feedback-state/feedback-state';
import { StatusBadge } from '../../feedback/status-badge/status-badge';
import { TextField } from '../../forms/public-api';
import { AppIcon } from '../../icons/app-icon/app-icon';
import { ScrollViewport } from '../../layout/scroll-viewport/scroll-viewport';
import {
  SplitTreeDetailTemplate,
  SplitTreeEmptyDetailTemplate,
  SplitTreeNodeBadgesTemplate,
} from '../split-tree-view.templates';
import type {
  SplitTreeDetailContext,
  SplitTreeItemAccessors,
  SplitTreeItemId,
  SplitTreeNode,
  SplitTreeNodeBadgeContext,
  SplitTreeRow,
} from '../split-tree-view.types';
import {
  buildSplitTree,
  findMatchingAndAncestorIds,
  flattenSplitTree,
  getSplitTreeTrail,
} from '../split-tree-view.utils';

@Component({
  selector: 'erp-split-tree-view',
  imports: [
    ActionButton,
    AppIcon,
    FeedbackState,
    NgTemplateOutlet,
    ScrollViewport,
    StatusBadge,
    TextField,
    UiTextPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './split-tree-view.html',
  styleUrl: './split-tree-view.scss',
  host: {
    '[style.--split-tree-detail-width.px]': 'detailPanelWidth()',
  },
})
export class SplitTreeView<T = unknown> {
  private readonly locale = inject(UI_LOCALIZATION);

  readonly items = input.required<readonly T[]>();
  readonly accessors = input.required<SplitTreeItemAccessors<T>>();
  readonly label = input.required<string>();
  readonly rootTitle = input<string | null>(null);
  readonly searchPlaceholder = input<string | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly error = input('');
  readonly emptyTitle = input('');
  readonly emptyMessage = input('');
  readonly emptyActionLabel = input('');
  readonly selectedId = input<SplitTreeItemId | null>(null);
  readonly detailPanelWidth = input(360);
  readonly initialDetailPanelOpen = input(true, { transform: booleanAttribute });
  readonly showDefaultTypeBadge = input(true, { transform: booleanAttribute });
  readonly showQuickAddChild = input(false, { transform: booleanAttribute });
  readonly showQuickMove = input(false, { transform: booleanAttribute });
  readonly showQuickEdit = input(false, { transform: booleanAttribute });

  readonly selectedChange = output<T | null>();
  readonly addChildRequested = output<T>();
  readonly moveRequested = output<T>();
  readonly editRequested = output<T>();
  readonly retryRequested = output<void>();
  readonly emptyActionRequested = output<void>();

  readonly detailTemplate = contentChild(SplitTreeDetailTemplate<T>);
  readonly emptyDetailTemplate = contentChild(SplitTreeEmptyDetailTemplate);
  readonly nodeBadgesTemplate = contentChild(SplitTreeNodeBadgesTemplate<T>);

  readonly searchQuery = signal('');
  readonly manualExpandedIds = signal<ReadonlySet<SplitTreeItemId>>(new Set<SplitTreeItemId>());
  readonly detailOpen = signal(true);
  private readonly internalSelectedId = signal<SplitTreeItemId | null>(null);
  private initializedExpansion = false;
  private initializedDetailOpen = false;

  readonly tree = computed(() => buildSplitTree(this.items(), this.accessors()));

  readonly activeSelectedId = computed<SplitTreeItemId | null>(() => {
    const controlled = this.selectedId();
    return controlled !== null ? controlled : this.internalSelectedId();
  });

  readonly searchMatches = computed(() =>
    findMatchingAndAncestorIds(this.tree().byId, this.accessors(), this.searchQuery()),
  );

  readonly hasSearchQuery = computed(() => this.searchQuery().trim().length > 0);

  readonly visibleIds = computed<ReadonlySet<SplitTreeItemId> | null>(() => {
    if (!this.hasSearchQuery()) return null;
    const { matchingIds, ancestorIds } = this.searchMatches();
    const visible = new Set<SplitTreeItemId>();
    matchingIds.forEach((id) => visible.add(id));
    ancestorIds.forEach((id) => visible.add(id));
    return visible;
  });

  readonly effectiveExpandedIds = computed<ReadonlySet<SplitTreeItemId>>(() => {
    const next = new Set(this.manualExpandedIds());
    this.searchMatches().ancestorIds.forEach((id) => next.add(id));
    return next;
  });

  readonly rows = computed<readonly SplitTreeRow<T>[]>(() =>
    flattenSplitTree(
      this.tree().roots,
      this.effectiveExpandedIds(),
      this.activeSelectedId(),
      this.searchMatches().matchingIds,
      this.visibleIds(),
    ),
  );

  readonly hasDetailPanel = computed(() => Boolean(this.detailTemplate()));
  readonly isDetailVisible = computed(() => this.hasDetailPanel() && this.detailOpen());
  readonly isRtl = computed(() => this.locale.direction() === 'rtl');

  readonly itemCountLabel = computed(() =>
    this.locale.translate('treeView.itemCount', 'core', { count: this.items().length }),
  );

  readonly resolvedRootTitle = computed(
    () => this.rootTitle() ?? this.locale.translate('treeView.companyTopLevelNoParent', 'core'),
  );

  readonly resolvedSearchPlaceholder = computed(
    () => this.searchPlaceholder() ?? this.locale.translate('actions.search', 'core'),
  );

  readonly resolvedEmptyTitle = computed(
    () => this.emptyTitle() || this.locale.translate('common.noData', 'core'),
  );

  readonly detailContext = computed<SplitTreeDetailContext<T> | null>(() => {
    const id = this.activeSelectedId();
    if (id === null) return null;
    const node = this.tree().byId.get(id);
    if (!node) return null;
    const trail = getSplitTreeTrail(this.tree().byId, id);
    const parent = node.parentId !== null ? (this.tree().byId.get(node.parentId) ?? null) : null;
    return {
      $implicit: node.item,
      node,
      parent,
      trail,
      children: node.children,
      depth: Math.max(1, trail.length),
      close: () => this.detailOpen.set(false),
      selectNode: (item: T) => this.selectItem(item),
    };
  });

  constructor() {
    effect(() => {
      const initial = this.initialDetailPanelOpen();
      if (!this.initializedDetailOpen) {
        this.initializedDetailOpen = true;
        untracked(() => this.detailOpen.set(initial));
      }
    });

    effect(() => {
      const { byId } = this.tree();
      if (!this.initializedExpansion && byId.size > 0) {
        this.initializedExpansion = true;
        const parents = new Set<SplitTreeItemId>();
        for (const node of byId.values()) {
          if (node.children.length > 0) parents.add(node.id);
        }
        untracked(() => this.manualExpandedIds.set(parents));
      }
    });
  }

  badgeContext(row: SplitTreeRow<T>): SplitTreeNodeBadgeContext<T> {
    return {
      $implicit: row.node.item,
      node: row.node,
      hasChildren: row.hasChildren,
      childCount: row.childCount,
    };
  }

  canAddChildFor(node: SplitTreeNode<T>): boolean {
    if (!this.showQuickAddChild()) return false;
    const check = this.accessors().canAddChild;
    return check ? check(node.item) : !node.isDeleted;
  }

  canMoveFor(node: SplitTreeNode<T>): boolean {
    if (!this.showQuickMove()) return false;
    const check = this.accessors().canMove;
    return check ? check(node.item) : !node.isDeleted;
  }

  canEditFor(node: SplitTreeNode<T>): boolean {
    if (!this.showQuickEdit()) return false;
    const check = this.accessors().canEdit;
    return check ? check(node.item) : !node.isDeleted;
  }

  toggleExpand(id: SplitTreeItemId, event?: Event): void {
    event?.stopPropagation();
    const next = new Set(this.manualExpandedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.manualExpandedIds.set(next);
  }

  expandAll(): void {
    const parents = new Set<SplitTreeItemId>();
    for (const node of this.tree().byId.values()) {
      if (node.children.length > 0) parents.add(node.id);
    }
    this.manualExpandedIds.set(parents);
  }

  collapseAll(): void {
    this.manualExpandedIds.set(new Set<SplitTreeItemId>());
  }

  toggleDetailPanel(): void {
    this.detailOpen.update((open) => !open);
  }

  selectItem(item: T): void {
    const id = this.accessors().getId(item);
    this.internalSelectedId.set(id);
    if (this.hasDetailPanel()) {
      this.detailOpen.set(true);
    }
    this.selectedChange.emit(item);
  }

  selectRoot(): void {
    this.internalSelectedId.set(null);
    this.selectedChange.emit(null);
  }

  requestAddChild(node: SplitTreeNode<T>, event: Event): void {
    event.stopPropagation();
    this.addChildRequested.emit(node.item);
  }

  requestMove(node: SplitTreeNode<T>, event: Event): void {
    event.stopPropagation();
    this.moveRequested.emit(node.item);
  }

  requestEdit(node: SplitTreeNode<T>, event: Event): void {
    event.stopPropagation();
    this.editRequested.emit(node.item);
  }

  onNodeKeydown(event: KeyboardEvent, row: SplitTreeRow<T>, index: number): void {
    const currentList = this.rows();
    const target = event.currentTarget as HTMLElement | null;
    const treeElement = target?.closest('[role="tree"]');

    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.selectItem(row.node.item);
        return;
      case 'ArrowDown': {
        event.preventDefault();
        const nextRow = currentList[index + 1];
        if (nextRow) this.focusRow(treeElement ?? null, nextRow.node.id);
        return;
      }
      case 'ArrowUp': {
        event.preventDefault();
        const prevRow = currentList[index - 1];
        if (prevRow) this.focusRow(treeElement ?? null, prevRow.node.id);
        return;
      }
      case 'ArrowRight': {
        event.preventDefault();
        if (this.isRtl()) {
          this.handleCollapseOrParent(row, treeElement ?? null);
        } else {
          this.handleExpandOrFirstChild(row, treeElement ?? null);
        }
        return;
      }
      case 'ArrowLeft': {
        event.preventDefault();
        if (this.isRtl()) {
          this.handleExpandOrFirstChild(row, treeElement ?? null);
        } else {
          this.handleCollapseOrParent(row, treeElement ?? null);
        }
        return;
      }
      default:
        return;
    }
  }

  private handleExpandOrFirstChild(row: SplitTreeRow<T>, treeElement: Element | null): void {
    if (!row.hasChildren) return;
    if (!row.expanded) {
      this.toggleExpand(row.node.id);
    } else {
      const firstChild = row.node.children[0];
      if (firstChild) this.focusRow(treeElement, firstChild.id);
    }
  }

  private handleCollapseOrParent(row: SplitTreeRow<T>, treeElement: Element | null): void {
    if (row.hasChildren && row.expanded) {
      this.toggleExpand(row.node.id);
    } else if (row.node.parentId !== null) {
      this.focusRow(treeElement, row.node.parentId);
    }
  }

  private focusRow(treeElement: Element | null, id: SplitTreeItemId): void {
    if (!treeElement) return;
    const escaped = String(id).replaceAll('"', '\\"');
    const el = treeElement.querySelector<HTMLElement>(`[data-tree-node-id="${escaped}"]`);
    el?.focus();
  }
}
