import type { CostCenterRequest } from '../models/cost-center';

export function normalizeCostCenterRequest(request: CostCenterRequest): CostCenterRequest {
  return {
    ...request,
    code: request.code.trim().toUpperCase(),
    nameEn: request.nameEn.trim(),
    nameAr: request.nameAr.trim(),
    descriptionEn: request.descriptionEn?.trim() || undefined,
    descriptionAr: request.descriptionAr?.trim() || undefined,
    parentCostCenterId: request.parentCostCenterId || undefined,
    managerId: request.managerId || undefined,
  };
}

export function normalizeCostCenterRequests(requests: readonly CostCenterRequest[]): CostCenterRequest[] {
  return requests.map(normalizeCostCenterRequest);
}
