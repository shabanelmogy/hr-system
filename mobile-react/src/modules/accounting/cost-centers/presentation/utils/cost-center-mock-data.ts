import { getNextMockSample } from '@/src/shared/utils/mockData';
import type { CostCenterRequest } from '../../domain/models/cost-center';

const costCenterSamples: readonly CostCenterRequest[] = [
  {
    code: 'CC-HQ',
    nameEn: 'Headquarters Cost Center',
    nameAr: 'مركز تكلفة الإدارة العامة',
    descriptionEn: 'Corporate central cost center.',
    descriptionAr: 'مركز التكلفة الرئيسي للمقر الإداري.',
  },
  {
    code: 'CC-TECH',
    nameEn: 'Technology & Development',
    nameAr: 'مركز تكلفة التكنولوجيا والتطوير',
    descriptionEn: 'Technology and systems allocation.',
    descriptionAr: 'توزيعات الأنظمة وتكنولوجيا المعلومات.',
  },
  {
    code: 'CC-OPS',
    nameEn: 'Operations & Logistics',
    nameAr: 'مركز تكلفة العمليات واللوجستيات',
    descriptionEn: 'Field and supply operations.',
    descriptionAr: 'عمليات التشغيل والإمداد.',
  },
];

export function getNextCostCenterMockData(usedIndexes: Set<number>): CostCenterRequest {
  return getNextMockSample(costCenterSamples, usedIndexes);
}
