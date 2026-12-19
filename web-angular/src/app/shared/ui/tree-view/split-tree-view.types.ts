export type SplitTreeItemId = string | number;

export interface SplitTreeNode<T> {
  readonly item: T;
  readonly id: SplitTreeItemId;
  readonly parentId: SplitTreeItemId | null;
  readonly code: string;
  readonly name: string;
  readonly secondaryName: string | null;
  readonly isDeleted: boolean;
  readonly isLeafStyle: boolean;
  readonly children: readonly SplitTreeNode<T>[];
}

export interface SplitTreeRow<T> {
  readonly node: SplitTreeNode<T>;
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly childCount: number;
  readonly expanded: boolean;
  readonly selected: boolean;
  readonly matching: boolean;
  readonly guideDepths: readonly number[];
}

export interface SplitTreeDetailContext<T> {
  readonly $implicit: T;
  readonly node: SplitTreeNode<T>;
  readonly parent: SplitTreeNode<T> | null;
  readonly trail: readonly SplitTreeNode<T>[];
  readonly children: readonly SplitTreeNode<T>[];
  readonly depth: number;
  readonly close: () => void;
  readonly selectNode: (item: T) => void;
}

export interface SplitTreeNodeBadgeContext<T> {
  readonly $implicit: T;
  readonly node: SplitTreeNode<T>;
  readonly hasChildren: boolean;
  readonly childCount: number;
}

export interface SplitTreeItemAccessors<T> {
  readonly getId: (item: T) => SplitTreeItemId;
  readonly getParentId: (item: T) => SplitTreeItemId | null | undefined;
  readonly getCode: (item: T) => string;
  readonly getName: (item: T) => string;
  readonly getSecondaryName?: (item: T) => string | null | undefined;
  readonly getIsDeleted?: (item: T) => boolean;
  readonly getIsLeafStyle?: (item: T) => boolean;
  readonly canAddChild?: (item: T) => boolean;
  readonly canMove?: (item: T) => boolean;
  readonly canEdit?: (item: T) => boolean;
  readonly searchFilter?: (item: T, normalizedTerm: string) => boolean;
}

export interface SplitTreeBuildResult<T> {
  readonly roots: readonly SplitTreeNode<T>[];
  readonly byId: ReadonlyMap<SplitTreeItemId, SplitTreeNode<T>>;
}
