import type { BranchRequest } from '../models/branch';

export function normalizeBranchRequest(request: BranchRequest): BranchRequest {
  return {
    ...request,
    code: request.code.trim().toUpperCase(),
    nameEn: request.nameEn.trim(),
    nameAr: request.nameAr.trim(),
    timeZoneId: request.timeZoneId?.trim() || undefined,
    openedOn: request.openedOn?.trim() || undefined,
    email: request.email?.trim() || undefined,
    phone: request.phone?.trim() || undefined,
    isHeadquarters: Boolean(request.isHeadquarters),
  };
}

export function normalizeBranchRequests(requests: readonly BranchRequest[]): BranchRequest[] {
  return requests.map(normalizeBranchRequest);
}
