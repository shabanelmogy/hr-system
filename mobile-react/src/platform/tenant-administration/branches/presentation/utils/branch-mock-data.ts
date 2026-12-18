import { getNextMockSample } from '@/src/shared/utils/mockData';
import type { BranchRequest } from '../../domain/models/branch';

const branchSamples: readonly BranchRequest[] = [
  {
    code: 'BR-CAI-001',
    nameEn: 'Cairo Headquarters',
    nameAr: 'المقر الرئيسي بالقاهرة',
    timeZoneId: 'Africa/Cairo',
    openedOn: '2026-01-01',
    email: 'cairo@example.com',
    phone: '+20 2 0000 0000',
    isHeadquarters: true,
  },
  {
    code: 'BR-ALEX-001',
    nameEn: 'Alexandria Branch',
    nameAr: 'فرع الإسكندرية',
    timeZoneId: 'Africa/Cairo',
    openedOn: '2026-02-01',
    email: 'alexandria@example.com',
    phone: '+20 3 0000 0000',
    isHeadquarters: false,
  },
];

export function getNextBranchMockData(usedIndexes: Set<number>): BranchRequest {
  return getNextMockSample(branchSamples, usedIndexes);
}
