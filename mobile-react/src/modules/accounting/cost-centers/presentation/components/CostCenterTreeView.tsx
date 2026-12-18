import { useTranslation } from 'react-i18next';

import { AppHierarchicalTree } from '@/src/shared/components/tree-view/AppHierarchicalTree';

import type { CostCenter } from '../../domain/models/cost-center';

interface Props {
  items: readonly CostCenter[];
  onView: (item: CostCenter) => void;
  onEdit?: (item: CostCenter) => void;
  onDelete?: (item: CostCenter) => void;
  onAddChild?: (item: CostCenter) => void;
  onReparent?: (item: CostCenter, newParentId: number | null) => Promise<void>;
  canEdit?: boolean;
  canCreate?: boolean;
  canDelete?: boolean;
}

export function CostCenterTreeView({
  items,
  onView,
  onEdit,
  onDelete,
  onAddChild,
  onReparent,
  canEdit,
  canCreate,
  canDelete,
}: Props) {
  const { t, i18n } = useTranslation();
  const isAr = (i18n.resolvedLanguage ?? i18n.language).startsWith('ar');

  return (
    <AppHierarchicalTree<CostCenter>
      canCreate={canCreate}
      canDelete={canDelete}
      canEdit={canEdit}
      entityName={t('organizationalStructure.tree.costCenterEntity')}
      entityNamePlural={t('organizationalStructure.tree.costCenterPlural')}
      getCode={(item) => item.code}
      getId={(item) => item.id}
      getLabel={(item) => (isAr ? (item.nameAr || item.nameEn) : (item.nameEn || item.nameAr))}
      getLeafIcon={() => 'wallet-outline'}
      getParentId={(item) => item.parentCostCenterId ?? null}
      getSecondaryLabel={(item) => (isAr ? item.nameEn : item.nameAr)}
      isItemDisabled={(item) => item.isDeleted}
      items={items}
      onAddChild={onAddChild}
      onDelete={onDelete}
      onEdit={onEdit}
      onReparent={
        onReparent
          ? (item, newParentId) => onReparent(item, newParentId !== null ? Number(newParentId) : null)
          : undefined
      }
      onView={onView}
      rootLabel={t('organizationalStructure.tree.costCenterRoot')}
    />
  );
}
