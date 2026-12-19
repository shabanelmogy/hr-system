export interface PageMeta {
  readonly currentPage: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

export interface RecruitmentPage<T> {
  readonly items: readonly T[];
  readonly metaData: PageMeta;
}

export interface LookupItem {
  readonly id: number;
  readonly code: string;
  readonly nameEn: string;
  readonly nameAr: string;
}

export interface RecruitmentDashboardSummary {
  readonly activeOpeningsCount: number;
  readonly activeApplicationsCount: number;
  readonly scheduledInterviewsCount: number;
  readonly pendingOffersCount: number;
  readonly hiredThisMonthCount: number;
  readonly pendingRequisitionsCount: number;
}

export interface JobRequisition {
  readonly id: number;
  readonly requisitionNumber: string;
  readonly positionTitleEn: string;
  readonly positionTitleAr: string;
  readonly branchNameEn: string;
  readonly branchNameAr: string;
  readonly departmentNameEn: string;
  readonly departmentNameAr: string;
  readonly requestedPositions: number;
  readonly hiredPositions: number;
  readonly remainingPositions: number;
  readonly status: number;
  readonly businessReason: string;
  readonly createdOn: string;
}

export interface ApprovedStaffingOption {
  readonly id: number;
  readonly envelopeCode: string;
  readonly positionId: number;
  readonly remainingAllocatable: number;
  readonly remainingToHire: number;
  readonly estimatedFiscalYearCostPerSlot: number;
  readonly currencyCode: string;
}

export interface JobOpening {
  readonly id: number;
  readonly openingNumber: string;
  readonly jobRequisitionId: number;
  readonly positionId: number;
  readonly positionTitleEn: string;
  readonly positionTitleAr: string;
  readonly branchId: number;
  readonly branchNameEn: string;
  readonly branchNameAr: string;
  readonly departmentId: number;
  readonly departmentNameEn: string;
  readonly departmentNameAr: string;
  readonly positionCount: number;
  readonly hiredCount: number;
  readonly availablePositions: number;
  readonly activeApplicationsCount: number;
  readonly status: number;
  readonly createdOn: string;
}

export interface EmploymentApplication {
  readonly id: number;
  readonly candidateId: number;
  readonly candidateName: string;
  readonly candidateEmail: string;
  readonly jobOpeningId: number;
  readonly openingNumber: string;
  readonly positionTitleEn: string;
  readonly positionTitleAr: string;
  readonly status: number;
  readonly interviewsCount: number;
  readonly expectedSalary: number | null;
  readonly expectedSalaryCurrencyCode: string | null;
  readonly lastStatusChangedOn: string;
}

export interface JobOffer {
  readonly id: number;
  readonly employmentApplicationId: number;
  readonly candidateName: string;
  readonly positionTitleEn: string;
  readonly positionTitleAr: string;
  readonly offeredSalary: number;
  readonly currencyCode: string;
  readonly payFrequency: number;
  readonly startDate: string;
  readonly expiryDate: string;
  readonly status: number;
  readonly createdOn: string;
}

export interface RecruitmentGeneralSettings {
  readonly defaultCurrency: string;
  readonly offerExpiryDays: number;
  readonly autoPublishOpening: boolean;
  readonly enforceHeadcountCapacity: boolean;
  readonly defaultProbationMonths: number;
  readonly enablePublicPortal: boolean;
  readonly inboundEmailAlias?: string;
}

export interface RecruitmentSettings {
  readonly stages: readonly Record<string, unknown>[];
  readonly rejectionReasons: readonly Record<string, unknown>[];
  readonly sources: readonly Record<string, unknown>[];
  readonly evaluationCriteria: readonly Record<string, unknown>[];
  readonly general: RecruitmentGeneralSettings;
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Invalid recruitment payload');
  return v as Rec;
};
const str = (v: unknown, fb = ''): string => (typeof v === 'string' ? v : fb);
const optStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const num = (v: unknown, fb = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const optNum = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;
const bool = (v: unknown): boolean => v === true;

function parsePage<T>(body: unknown, itemFn: (raw: unknown) => T): RecruitmentPage<T> {
  const o = rec(body);
  const items = Array.isArray(o['items']) ? o['items'] : [];
  const meta = rec(o['metaData'] ?? o['metadata'] ?? {});
  return {
    items: items.map(itemFn),
    metaData: {
      currentPage: num(meta['currentPage'] ?? meta['pageNumber'], 1),
      pageSize: num(meta['pageSize'], 10),
      totalCount: num(meta['totalCount'], items.length),
      totalPages: num(meta['totalPages'], 1),
    },
  };
}

export const parseLookups = (body: unknown): readonly LookupItem[] =>
  (Array.isArray(body) ? body : []).map((raw) => {
    const o = rec(raw);
    return {
      id: num(o['id']),
      code: str(o['code'] ?? o['branchCode'] ?? o['positionCode']),
      nameEn: str(o['nameEn'] ?? o['titleEn'] ?? o['nameAr']),
      nameAr: str(o['nameAr'] ?? o['titleAr'] ?? o['nameEn']),
    };
  });

export const parseDashboard = (raw: unknown): RecruitmentDashboardSummary => {
  const o = rec(raw);
  return {
    activeOpeningsCount: num(o['activeOpeningsCount'] ?? o['openPositionsCount']),
    activeApplicationsCount: num(o['activeApplicationsCount'] ?? o['totalApplicationsCount']),
    scheduledInterviewsCount: num(o['scheduledInterviewsCount'] ?? o['upcomingInterviewsCount']),
    pendingOffersCount: num(o['pendingOffersCount'] ?? o['activeOffersCount']),
    hiredThisMonthCount: num(o['hiredThisMonthCount'] ?? o['hiredCount']),
    pendingRequisitionsCount: num(o['pendingRequisitionsCount']),
  };
};

export const parseStaffingOptions = (body: unknown): readonly ApprovedStaffingOption[] =>
  (Array.isArray(body) ? body : []).map((raw) => {
    const o = rec(raw);
    return {
      id: num(o['id']),
      envelopeCode: str(o['envelopeCode']),
      positionId: num(o['positionId']),
      remainingAllocatable: num(o['remainingAllocatable']),
      remainingToHire: num(o['remainingToHire']),
      estimatedFiscalYearCostPerSlot: num(o['estimatedFiscalYearCostPerSlot']),
      currencyCode: str(o['currencyCode']),
    };
  });

export const parseRequisition = (raw: unknown): JobRequisition => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    requisitionNumber: str(o['requisitionNumber']),
    positionTitleEn: str(o['positionTitleEn']),
    positionTitleAr: str(o['positionTitleAr']),
    branchNameEn: str(o['branchNameEn']),
    branchNameAr: str(o['branchNameAr']),
    departmentNameEn: str(o['departmentNameEn']),
    departmentNameAr: str(o['departmentNameAr']),
    requestedPositions: num(o['requestedPositions']),
    hiredPositions: num(o['hiredPositions']),
    remainingPositions: num(o['remainingPositions']),
    status: num(o['status'], 1),
    businessReason: str(o['businessReason']),
    createdOn: str(o['createdOn']),
  };
};
export const parseRequisitionPage = (body: unknown) => parsePage(body, parseRequisition);

export const parseOpening = (raw: unknown): JobOpening => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    openingNumber: str(o['openingNumber']),
    jobRequisitionId: num(o['jobRequisitionId']),
    positionId: num(o['positionId']),
    positionTitleEn: str(o['positionTitleEn']),
    positionTitleAr: str(o['positionTitleAr']),
    branchId: num(o['branchId']),
    branchNameEn: str(o['branchNameEn']),
    branchNameAr: str(o['branchNameAr']),
    departmentId: num(o['departmentId']),
    departmentNameEn: str(o['departmentNameEn']),
    departmentNameAr: str(o['departmentNameAr']),
    positionCount: num(o['positionCount']),
    hiredCount: num(o['hiredCount']),
    availablePositions: num(o['availablePositions']),
    activeApplicationsCount: num(o['activeApplicationsCount']),
    status: num(o['status'], 1),
    createdOn: str(o['createdOn']),
  };
};
export const parseOpeningPage = (body: unknown) => parsePage(body, parseOpening);

export const parseApplication = (raw: unknown): EmploymentApplication => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    candidateId: num(o['candidateId']),
    candidateName: str(o['candidateName']),
    candidateEmail: str(o['candidateEmail']),
    jobOpeningId: num(o['jobOpeningId']),
    openingNumber: str(o['openingNumber']),
    positionTitleEn: str(o['positionTitleEn']),
    positionTitleAr: str(o['positionTitleAr']),
    status: num(o['status'], 2),
    interviewsCount: num(o['interviewsCount']),
    expectedSalary: optNum(o['expectedSalary']),
    expectedSalaryCurrencyCode: optStr(o['expectedSalaryCurrencyCode']),
    lastStatusChangedOn: str(o['lastStatusChangedOn']),
  };
};
export const parseApplicationPage = (body: unknown) => parsePage(body, parseApplication);

export const parseOffer = (raw: unknown): JobOffer => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    employmentApplicationId: num(o['employmentApplicationId']),
    candidateName: str(o['candidateName']),
    positionTitleEn: str(o['positionTitleEn']),
    positionTitleAr: str(o['positionTitleAr']),
    offeredSalary: num(o['offeredSalary'] ?? o['baseSalary']),
    currencyCode: str(o['currencyCode']),
    payFrequency: num(o['payFrequency'], 4),
    startDate: str(o['startDate']),
    expiryDate: str(o['expiryDate']),
    status: num(o['status'], 1),
    createdOn: str(o['createdOn']),
  };
};
export const parseOfferPage = (body: unknown) => parsePage(body, parseOffer);

export const parseSettings = (raw: unknown): RecruitmentSettings => {
  const o = rec(raw);
  const g = rec(o['general'] ?? {});
  const alias = optStr(g['inboundEmailAlias']);
  return {
    stages: Array.isArray(o['stages']) ? (o['stages'] as Record<string, unknown>[]) : [],
    rejectionReasons: Array.isArray(o['rejectionReasons'])
      ? (o['rejectionReasons'] as Record<string, unknown>[])
      : [],
    sources: Array.isArray(o['sources']) ? (o['sources'] as Record<string, unknown>[]) : [],
    evaluationCriteria: Array.isArray(o['evaluationCriteria'])
      ? (o['evaluationCriteria'] as Record<string, unknown>[])
      : [],
    general: {
      defaultCurrency: str(g['defaultCurrency'], 'EGP'),
      offerExpiryDays: num(g['offerExpiryDays'], 14),
      autoPublishOpening: bool(g['autoPublishOpening']),
      enforceHeadcountCapacity: bool(g['enforceHeadcountCapacity']),
      defaultProbationMonths: num(g['defaultProbationMonths'], 3),
      enablePublicPortal: bool(g['enablePublicPortal']),
      ...(alias !== null ? { inboundEmailAlias: alias } : {}),
    },
  };
};
