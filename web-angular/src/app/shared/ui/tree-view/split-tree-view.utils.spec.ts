import {
  buildSplitTree,
  findMatchingAndAncestorIds,
  flattenSplitTree,
  getSplitTreeDescendantIds,
  getSplitTreeTrail,
} from './split-tree-view.utils';
import type { SplitTreeItemAccessors } from './split-tree-view.types';

interface SampleItem {
  readonly id: number;
  readonly parentId: number | null;
  readonly code: string;
  readonly name: string;
}

const accessors: SplitTreeItemAccessors<SampleItem> = {
  getId: (item) => item.id,
  getParentId: (item) => item.parentId,
  getCode: (item) => item.code,
  getName: (item) => item.name,
};

describe('split-tree-view utils', () => {
  const items: readonly SampleItem[] = [
    { id: 1, parentId: null, code: '1', name: 'Assets' },
    { id: 2, parentId: 1, code: '11', name: 'Current Assets' },
    { id: 3, parentId: 2, code: '1101', name: 'Cash' },
    { id: 4, parentId: 999, code: '9', name: 'Orphan Root' },
  ];

  it('builds a hierarchy and attaches orphan nodes to roots', () => {
    const result = buildSplitTree(items, accessors);
    expect(result.roots.map((n) => n.id)).toEqual([1, 4]);
    expect(result.byId.get(1)?.children.map((n) => n.id)).toEqual([2]);
    expect(result.byId.get(2)?.children.map((n) => n.id)).toEqual([3]);
    expect(result.byId.get(1)?.isLeafStyle).toBe(false);
    expect(result.byId.get(3)?.isLeafStyle).toBe(true);
    expect(result.byId.get(4)?.parentId).toBeNull();
  });

  it('handles parent cycles without crashing', () => {
    const cyclic: readonly SampleItem[] = [
      { id: 1, parentId: 2, code: 'A', name: 'A' },
      { id: 2, parentId: 1, code: 'B', name: 'B' },
    ];
    const result = buildSplitTree(cyclic, accessors);
    expect(result.roots.length).toBeGreaterThanOrEqual(1);
    expect(result.byId.size).toBe(2);
  });

  it('finds matching nodes and collects ancestor IDs', () => {
    const result = buildSplitTree(items, accessors);
    const { matchingIds, ancestorIds } = findMatchingAndAncestorIds(result.byId, accessors, 'cash');
    expect([...matchingIds]).toEqual([3]);
    expect([...ancestorIds].sort()).toEqual([1, 2]);
  });

  it('flattens expanded nodes with guide depths and selection state', () => {
    const result = buildSplitTree(items, accessors);
    const rows = flattenSplitTree(result.roots, new Set([1, 2]), 3, new Set([3]));
    expect(rows.map((r) => ({ id: r.node.id, depth: r.depth, guides: r.guideDepths }))).toEqual([
      { id: 1, depth: 0, guides: [] },
      { id: 2, depth: 1, guides: [0] },
      { id: 3, depth: 2, guides: [0, 1] },
      { id: 4, depth: 0, guides: [] },
    ]);
    expect(rows[2]?.selected).toBe(true);
    expect(rows[2]?.matching).toBe(true);
  });

  it('computes breadcrumb trail and descendant IDs', () => {
    const result = buildSplitTree(items, accessors);
    expect(getSplitTreeTrail(result.byId, 3).map((n) => n.code)).toEqual(['1', '11', '1101']);
    expect([...getSplitTreeDescendantIds(result.byId, 1)].sort()).toEqual([2, 3]);
    expect([...getSplitTreeDescendantIds(result.byId, 3)]).toEqual([]);
  });
});
