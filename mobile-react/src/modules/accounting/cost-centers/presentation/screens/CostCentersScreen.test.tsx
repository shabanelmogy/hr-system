import React from 'react';
import { render } from '@testing-library/react-native';

import { CostCenterTreeView } from '../components/CostCenterTreeView';

const treeCapture: { props: Record<string, unknown> | null } = { props: null };

jest.mock('@/src/shared/components/tree-view/AppHierarchicalTree', () => ({
  AppHierarchicalTree: (props: Record<string, unknown>) => {
    treeCapture.props = props;
    return null;
  },
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en', resolvedLanguage: 'en' },
    t: (key: string) => key,
  }),
}));

const items = [
  {
    id: 1,
    code: 'CC-ROOT',
    nameEn: 'Root',
    nameAr: 'الجذر',
    parentCostCenterId: undefined,
    isDeleted: false,
    createdOn: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    code: 'CC-CHILD',
    nameEn: 'Child',
    nameAr: 'فرعي',
    parentCostCenterId: 1,
    isDeleted: false,
    createdOn: '2026-01-01T00:00:00Z',
  },
];

describe('accounting cost-center tree pattern', () => {
  it('composes the cost-center tree with the shared hierarchical tree', async () => {
    await render(
      <CostCenterTreeView
        canCreate
        canDelete
        canEdit
        items={items}
        onAddChild={jest.fn()}
        onDelete={jest.fn()}
        onEdit={jest.fn()}
        onReparent={jest.fn(async () => undefined)}
        onView={jest.fn()}
      />,
    );

    expect(treeCapture.props).not.toBeNull();
    expect(treeCapture.props?.items).toBe(items);
    expect(treeCapture.props?.canCreate).toBe(true);
    expect(treeCapture.props?.canEdit).toBe(true);
    expect(treeCapture.props?.canDelete).toBe(true);
    expect(
      treeCapture.props?.getParentId &&
      (treeCapture.props.getParentId as (item: typeof items[number]) => number | null)(items[1]),
    ).toBe(1);
    expect(treeCapture.props?.getLeafIcon).toEqual(expect.any(Function));
  });
});
