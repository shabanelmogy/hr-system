import type {
  SplitTreeBuildResult,
  SplitTreeItemAccessors,
  SplitTreeItemId,
  SplitTreeNode,
  SplitTreeRow,
} from './split-tree-view.types';

function normalizeParentId(value: SplitTreeItemId | null | undefined): SplitTreeItemId | null {
  if (value === null || value === undefined || value === 0 || value === '') return null;
  return value;
}

interface MutableSplitTreeNode<T> {
  readonly item: T;
  readonly id: SplitTreeItemId;
  parentId: SplitTreeItemId | null;
  readonly code: string;
  readonly name: string;
  readonly secondaryName: string | null;
  readonly isDeleted: boolean;
  readonly hasExplicitLeafStyle: boolean;
  isLeafStyle: boolean;
  readonly children: MutableSplitTreeNode<T>[];
}

function createsCycle<T>(
  map: ReadonlyMap<SplitTreeItemId, MutableSplitTreeNode<T>>,
  nodeId: SplitTreeItemId,
  candidateParentId: SplitTreeItemId,
): boolean {
  let cursor: SplitTreeItemId | null = candidateParentId;
  const visited = new Set<SplitTreeItemId>([nodeId]);
  while (cursor !== null) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    const parent = map.get(cursor);
    if (!parent) return false;
    cursor = normalizeParentId(parent.parentId);
  }
  return false;
}

export function buildSplitTree<T>(
  items: readonly T[],
  accessors: SplitTreeItemAccessors<T>,
): SplitTreeBuildResult<T> {
  const mutable = new Map<SplitTreeItemId, MutableSplitTreeNode<T>>();

  for (const item of items) {
    const id = accessors.getId(item);
    const rawSecondary = accessors.getSecondaryName?.(item);
    const secondary = typeof rawSecondary === 'string' && rawSecondary.trim() ? rawSecondary : null;
    const hasExplicitLeafStyle = typeof accessors.getIsLeafStyle === 'function';
    mutable.set(id, {
      item,
      id,
      parentId: normalizeParentId(accessors.getParentId(item)),
      code: accessors.getCode(item),
      name: accessors.getName(item),
      secondaryName: secondary,
      isDeleted: accessors.getIsDeleted?.(item) ?? false,
      hasExplicitLeafStyle,
      isLeafStyle: accessors.getIsLeafStyle ? accessors.getIsLeafStyle(item) : false,
      children: [],
    });
  }

  const roots: MutableSplitTreeNode<T>[] = [];
  for (const node of mutable.values()) {
    const parentId = node.parentId;
    if (
      parentId !== null &&
      parentId !== node.id &&
      mutable.has(parentId) &&
      !createsCycle(mutable, node.id, parentId)
    ) {
      mutable.get(parentId)!.children.push(node);
    } else {
      node.parentId = null;
      roots.push(node);
    }
  }

  for (const node of mutable.values()) {
    if (!node.hasExplicitLeafStyle) {
      node.isLeafStyle = node.children.length === 0;
    }
  }

  const byId = new Map<SplitTreeItemId, SplitTreeNode<T>>();
  const freeze = (node: MutableSplitTreeNode<T>): SplitTreeNode<T> => {
    const frozen: SplitTreeNode<T> = {
      item: node.item,
      id: node.id,
      parentId: node.parentId,
      code: node.code,
      name: node.name,
      secondaryName: node.secondaryName,
      isDeleted: node.isDeleted,
      isLeafStyle: node.isLeafStyle,
      children: node.children.map(freeze),
    };
    byId.set(frozen.id, frozen);
    return frozen;
  };

  return {
    roots: roots.map(freeze),
    byId,
  };
}

export function findMatchingAndAncestorIds<T>(
  byId: ReadonlyMap<SplitTreeItemId, SplitTreeNode<T>>,
  accessors: SplitTreeItemAccessors<T>,
  query: string,
): {
  readonly matchingIds: ReadonlySet<SplitTreeItemId>;
  readonly ancestorIds: ReadonlySet<SplitTreeItemId>;
} {
  const term = query.trim().toLowerCase();
  if (!term) {
    return {
      matchingIds: new Set<SplitTreeItemId>(),
      ancestorIds: new Set<SplitTreeItemId>(),
    };
  }

  const matchingIds = new Set<SplitTreeItemId>();
  const ancestorIds = new Set<SplitTreeItemId>();

  for (const node of byId.values()) {
    const matched = accessors.searchFilter
      ? accessors.searchFilter(node.item, term)
      : node.code.toLowerCase().includes(term) ||
        node.name.toLowerCase().includes(term) ||
        (node.secondaryName?.toLowerCase().includes(term) ?? false);
    if (!matched) continue;

    matchingIds.add(node.id);
    let currentParentId = node.parentId;
    const seen = new Set<SplitTreeItemId>([node.id]);
    while (currentParentId !== null && !seen.has(currentParentId)) {
      seen.add(currentParentId);
      ancestorIds.add(currentParentId);
      currentParentId = byId.get(currentParentId)?.parentId ?? null;
    }
  }

  return { matchingIds, ancestorIds };
}

export function flattenSplitTree<T>(
  roots: readonly SplitTreeNode<T>[],
  effectiveExpanded: ReadonlySet<SplitTreeItemId>,
  selectedId: SplitTreeItemId | null,
  matchingIds: ReadonlySet<SplitTreeItemId>,
  visibleIds: ReadonlySet<SplitTreeItemId> | null = null,
): readonly SplitTreeRow<T>[] {
  const rows: SplitTreeRow<T>[] = [];

  const visit = (node: SplitTreeNode<T>, depth: number, guideDepths: readonly number[]): void => {
    if (visibleIds !== null && !visibleIds.has(node.id)) return;
    const hasChildren = node.children.length > 0;
    const expanded = hasChildren && effectiveExpanded.has(node.id);
    rows.push({
      node,
      depth,
      hasChildren,
      childCount: node.children.length,
      expanded,
      selected: selectedId !== null && node.id === selectedId,
      matching: matchingIds.has(node.id),
      guideDepths,
    });
    if (expanded) {
      const nextGuides = [...guideDepths, depth];
      for (const child of node.children) {
        visit(child, depth + 1, nextGuides);
      }
    }
  };

  for (const root of roots) {
    visit(root, 0, []);
  }
  return rows;
}

export function getSplitTreeTrail<T>(
  byId: ReadonlyMap<SplitTreeItemId, SplitTreeNode<T>>,
  id: SplitTreeItemId,
): readonly SplitTreeNode<T>[] {
  const trail: SplitTreeNode<T>[] = [];
  const seen = new Set<SplitTreeItemId>();
  let cursor = byId.get(id) ?? null;
  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    trail.unshift(cursor);
    cursor = cursor.parentId !== null ? (byId.get(cursor.parentId) ?? null) : null;
  }
  return trail;
}

export function getSplitTreeDescendantIds<T>(
  byId: ReadonlyMap<SplitTreeItemId, SplitTreeNode<T>>,
  rootId: SplitTreeItemId,
): ReadonlySet<SplitTreeItemId> {
  const descendants = new Set<SplitTreeItemId>();
  const root = byId.get(rootId);
  if (!root) return descendants;

  const stack = [...root.children];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (descendants.has(current.id)) continue;
    descendants.add(current.id);
    for (const child of current.children) {
      stack.push(child);
    }
  }
  return descendants;
}
