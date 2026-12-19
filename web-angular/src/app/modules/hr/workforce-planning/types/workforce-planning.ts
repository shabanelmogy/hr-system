export type WorkforcePlanStatus = 1 | 2 | 3 | 4 | 5 | 6;
export type WorkforceBudgetStatus = 1 | 2 | 3 | 4 | 5 | 6;
export type EnvelopeAmendmentStatus = 1 | 2 | 3 | 4;
export type StaffingRequestStatus = 1 | 2 | 3 | 4 | 5;
export type StaffingRequestType = 1 | 2;
export type StaffingRequestPriority = 1 | 2 | 3 | 4;
export type StaffingRequestCloseReason = 1 | 2 | 3;

export interface WorkforcePageMeta {
  readonly currentPage: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
}

export interface WorkforcePage<T> {
  readonly items: readonly T[];
  readonly metaData: WorkforcePageMeta;
}

export interface LookupOption {
  readonly id: number;
  readonly code: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly status?: number;
}

export interface WorkforcePlanPeriodTarget {
  readonly id?: number;
  readonly fiscalPeriodId: number;
  readonly newHireSlots: number;
  readonly replacementSlots: number;
}

export interface WorkforcePlanLine {
  readonly id?: number;
  readonly positionId: number;
  readonly targetBranchId: number | null;
  readonly departmentId?: number;
  readonly divisionId?: number;
  readonly baselineHeadcount?: number;
  readonly baselineAsOfDate?: string;
  readonly targetHeadcount?: number;
  readonly newHireSlots: number;
  readonly replacementSlots: number;
  readonly plannedHiringSlots?: number;
  readonly justification?: string | null;
  readonly periodTargets: readonly WorkforcePlanPeriodTarget[];
}

export interface WorkforcePlanListItem {
  readonly id: number;
  readonly planSeriesId: string;
  readonly planCode: string;
  readonly fiscalYearId: number;
  readonly revisionNumber: number;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly status: WorkforcePlanStatus;
  readonly linesCount: number;
  readonly newHireSlots: number;
  readonly replacementSlots: number;
  readonly plannedHiringSlots: number;
  readonly isEffective: boolean;
  readonly isDeleted: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
}

export interface WorkforcePlanDetail {
  readonly id: number;
  readonly planSeriesId: string;
  readonly planCode: string;
  readonly fiscalYearId: number;
  readonly revisionNumber: number;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly status: WorkforcePlanStatus;
  readonly description: string | null;
  readonly decisionReason: string | null;
  readonly isDeleted: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
  readonly lines: readonly WorkforcePlanLine[];
}

export interface WorkforcePlanMutation {
  readonly planCode: string;
  readonly fiscalYearId: number;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly description: string | null;
  readonly lines: readonly WorkforcePlanLine[];
}

export interface WorkforcePlanQuery {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly fiscalYearId?: number;
  readonly status?: string;
  readonly recordStatus?: 'active' | 'archived' | 'all';
  readonly search?: string;
  readonly sortBy: 'planCode' | 'titleEn' | 'titleAr' | 'status' | 'createdOn';
  readonly sortDirection: 'asc' | 'desc';
}

export interface BudgetSourcePlanPeriod {
  readonly fiscalPeriodId: number;
  readonly newHireSlots: number;
  readonly replacementSlots: number;
}

export interface BudgetSourcePlanLine {
  readonly id: number;
  readonly positionId: number;
  readonly targetBranchId: number | null;
  readonly departmentId: number;
  readonly divisionId: number;
  readonly baselineHeadcount: number;
  readonly newHireSlots: number;
  readonly replacementSlots: number;
  readonly plannedHiringSlots: number;
  readonly periodTargets: readonly BudgetSourcePlanPeriod[];
}

export interface BudgetSourcePlan {
  readonly id: number;
  readonly planCode: string;
  readonly fiscalYearId: number;
  readonly revisionNumber: number;
  readonly titleEn: string;
  readonly titleAr: string;
  readonly fiscalPeriodIds: readonly number[];
  readonly lines: readonly BudgetSourcePlanLine[];
}

export interface WorkforceBudgetPeriodAllocation {
  readonly fiscalPeriodId: number;
  readonly targetHeadcount: number;
  readonly allocatedSalaryCost: number;
  readonly allocatedRecruitmentCost: number;
}

export interface WorkforceBudgetLine {
  readonly workforcePlanLineId: number;
  readonly authorizedHeadcount: number;
  readonly allocatedSalaryBudget: number;
  readonly allocatedRecruitmentBudget: number;
  readonly periodAllocations: readonly WorkforceBudgetPeriodAllocation[];
}

export interface WorkforceBudgetListItem {
  readonly id: number;
  readonly budgetCode: string;
  readonly workforcePlanId: number;
  readonly fiscalYearId: number;
  readonly revisionNumber: number;
  readonly currencyCode: string;
  readonly status: WorkforceBudgetStatus;
  readonly totalAuthorizedHeadcount: number;
  readonly totalSalaryBudget: number;
  readonly totalRecruitmentBudget: number;
  readonly grandTotalBudget: number;
  readonly isEffective: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
}

export interface WorkforceBudgetDetail {
  readonly id: number;
  readonly budgetCode: string;
  readonly workforcePlanId: number;
  readonly fiscalYearId: number;
  readonly revisionNumber: number;
  readonly currencyCode: string;
  readonly status: WorkforceBudgetStatus;
  readonly calculationPolicyVersion: string;
  readonly decisionReason: string | null;
  readonly totalAuthorizedHeadcount: number;
  readonly totalSalaryBudget: number;
  readonly totalRecruitmentBudget: number;
  readonly grandTotalBudget: number;
  readonly isEffective: boolean;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
  readonly lines: readonly WorkforceBudgetLine[];
}

export interface WorkforceBudgetMutation {
  readonly budgetCode: string;
  readonly workforcePlanId: number;
  readonly currencyCode: string;
  readonly lines: readonly WorkforceBudgetLine[];
}

export interface WorkforceBudgetQuery {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly fiscalYearId?: number;
  readonly workforcePlanId?: number;
  readonly status?: string;
  readonly search?: string;
  readonly sortBy: 'budgetCode' | 'status' | 'createdOn' | 'grandTotal';
  readonly sortDirection: 'asc' | 'desc';
}

export interface PositionEnvelopeListItem {
  readonly id: number;
  readonly envelopeCode: string;
  readonly workforceBudgetId: number;
  readonly fiscalYearId: number;
  readonly positionId: number;
  readonly branchId: number | null;
  readonly departmentId: number;
  readonly divisionId: number;
  readonly currencyCode: string;
  readonly authorizedHeadcount: number;
  readonly reservedHeadcount: number;
  readonly hiredHeadcount: number;
  readonly availableHeadcount: number;
  readonly authorizedSalaryBudget: number;
  readonly reservedSalaryBudget: number;
  readonly contractedSalaryBudget: number;
  readonly availableSalaryBudget: number;
  readonly createdOn: string;
  readonly rowVersion: string;
}

export interface PositionEnvelopeDetail extends PositionEnvelopeListItem {
  readonly workforceBudgetLineId: number;
  readonly workforcePlanId: number;
  readonly workforcePlanLineId: number;
  readonly calculationPolicyVersion: string;
  readonly updatedOn: string | null;
}

export interface PositionEnvelopeQuery {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly fiscalYearId?: number;
  readonly search?: string;
  readonly sortBy: 'envelopeCode' | 'createdOn';
  readonly sortDirection: 'asc' | 'desc';
}

export interface EnvelopeAmendmentListItem {
  readonly id: number;
  readonly envelopeId: number;
  readonly envelopeCode: string;
  readonly additionalHeadcount: number;
  readonly additionalSalaryCost: number;
  readonly status: EnvelopeAmendmentStatus;
  readonly createdOn: string;
  readonly updatedOn: string | null;
  readonly rowVersion: string;
}

export interface EnvelopeAmendmentDetail extends EnvelopeAmendmentListItem {
  readonly justification: string;
  readonly decisionReason: string | null;
}

export interface EnvelopeAmendmentMutation {
  readonly envelopeId: number;
  readonly additionalHeadcount: number;
  readonly additionalSalaryCost: number;
  readonly justification: string;
}

export interface EnvelopeAmendmentQuery {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly status?: string;
  readonly search?: string;
  readonly sortBy: 'createdOn';
  readonly sortDirection: 'asc' | 'desc';
}

export interface StaffingRequestListItem {
  readonly id: number;
  readonly envelopeId: number;
  readonly envelopeCode: string;
  readonly requestedHeadcount: number;
  readonly estimatedAnnualSalaryPerSlot: number;
  readonly estimatedFiscalYearCostPerSlot: number;
  readonly totalReservedCost: number;
  readonly targetStartDate: string;
  readonly requestType: StaffingRequestType;
  readonly priority: StaffingRequestPriority;
  readonly status: StaffingRequestStatus;
  readonly remainingAllocatable: number;
  readonly remainingToHire: number;
  readonly createdOn: string;
  readonly rowVersion: string;
}

export interface StaffingRequestDetail extends StaffingRequestListItem {
  readonly justification: string;
  readonly currencyCode: string;
  readonly calculationPolicyVersion: string;
  readonly closeReason: StaffingRequestCloseReason | null;
  readonly decisionReason: string | null;
  readonly updatedOn: string | null;
}

export interface StaffingRequestMutation {
  readonly envelopeId: number;
  readonly requestedHeadcount: number;
  readonly estimatedAnnualSalaryPerSlot: number;
  readonly targetStartDate: string;
  readonly requestType: StaffingRequestType;
  readonly priority: StaffingRequestPriority;
  readonly justification: string;
}

export interface StaffingRequestQuery {
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly status?: string;
  readonly search?: string;
  readonly sortBy: 'createdOn' | 'targetStartDate';
  readonly sortDirection: 'asc' | 'desc';
}

export interface WorkforceTraceNode {
  readonly key: string;
  readonly kind: string;
  readonly title: string;
  readonly status: string | null;
  readonly occurredOn: string | null;
  readonly fiscalCost: number | null;
  readonly currencyCode: string | null;
}

export interface WorkforceTraceEdge {
  readonly fromKey: string;
  readonly toKey: string;
  readonly relation: string;
}

export interface HiringTrace {
  readonly nodes: readonly WorkforceTraceNode[];
  readonly edges: readonly WorkforceTraceEdge[];
}

export interface PlanCommitmentRow {
  readonly fiscalYearId: number;
  readonly positionEnvelopeId: number;
  readonly envelopeCode: string;
  readonly workforceBudgetId: number;
  readonly budgetCode: string;
  readonly workforcePlanId: number;
  readonly planCode: string;
  readonly positionId: number;
  readonly branchId: number | null;
  readonly authorizedHeadcount: number;
  readonly reservedHeadcount: number;
  readonly hiredHeadcount: number;
  readonly availableHeadcount: number;
  readonly authorizedSalaryCost: number | null;
  readonly reservedSalaryCost: number | null;
  readonly contractedSalaryCost: number | null;
  readonly availableSalaryCost: number | null;
  readonly currencyCode: string | null;
  readonly staffingRequests: number;
  readonly requisitions: number;
  readonly openings: number;
  readonly offers: number;
  readonly hires: number;
}

export interface PlanCommitmentQuery {
  readonly fiscalYearId: number;
  readonly pageNumber: number;
  readonly pageSize: number;
}

type Rec = Record<string, unknown>;
const rec = (value: unknown): Rec => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw Error('Invalid workforce payload');
  }
  return value as Rec;
};
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const optStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const optNum = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;
const bool = (v: unknown): boolean => v === true;

function parsePage<T>(body: unknown, parseItem: (raw: unknown) => T): WorkforcePage<T> {
  const obj = rec(body);
  const rawItems = Array.isArray(obj['items']) ? obj['items'] : [];
  const meta = rec(obj['metaData'] ?? obj['metadata'] ?? {});
  return {
    items: rawItems.map(parseItem),
    metaData: {
      currentPage: num(meta['currentPage'] ?? meta['pageNumber'], 1),
      pageSize: num(meta['pageSize'], 10),
      totalCount: num(meta['totalCount'], rawItems.length),
      totalPages: num(meta['totalPages'], 1),
    },
  };
}

export function parseLookups(body: unknown): readonly LookupOption[] {
  const list = Array.isArray(body) ? body : [];
  return list.map((raw) => {
    const o = rec(raw);
    const status = optNum(o['status']);
    return {
      id: num(o['id']),
      code: str(o['code'] ?? o['branchCode'] ?? o['positionCode']),
      nameAr: str(o['nameAr'] ?? o['titleAr'] ?? o['nameEn']),
      nameEn: str(o['nameEn'] ?? o['titleEn'] ?? o['nameAr']),
      ...(status !== null ? { status } : {}),
    };
  });
}

export const parseWorkforcePlanListItem = (raw: unknown): WorkforcePlanListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    planSeriesId: str(o['planSeriesId']),
    planCode: str(o['planCode']),
    fiscalYearId: num(o['fiscalYearId']),
    revisionNumber: num(o['revisionNumber'], 1),
    titleEn: str(o['titleEn']),
    titleAr: str(o['titleAr']),
    status: num(o['status'], 1) as WorkforcePlanStatus,
    linesCount: num(o['linesCount']),
    newHireSlots: num(o['newHireSlots']),
    replacementSlots: num(o['replacementSlots']),
    plannedHiringSlots: num(o['plannedHiringSlots']),
    isEffective: bool(o['isEffective']),
    isDeleted: bool(o['isDeleted']),
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseWorkforcePlanPage = (body: unknown) =>
  parsePage(body, parseWorkforcePlanListItem);

export const parseWorkforcePlanDetail = (raw: unknown): WorkforcePlanDetail => {
  const o = rec(raw);
  const linesRaw = Array.isArray(o['lines']) ? o['lines'] : [];
  return {
    id: num(o['id']),
    planSeriesId: str(o['planSeriesId']),
    planCode: str(o['planCode']),
    fiscalYearId: num(o['fiscalYearId']),
    revisionNumber: num(o['revisionNumber'], 1),
    titleEn: str(o['titleEn']),
    titleAr: str(o['titleAr']),
    status: num(o['status'], 1) as WorkforcePlanStatus,
    description: optStr(o['description']),
    decisionReason: optStr(o['decisionReason']),
    isDeleted: bool(o['isDeleted']),
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
    lines: linesRaw.map((lineRaw) => {
      const l = rec(lineRaw);
      const targetsRaw = Array.isArray(l['periodTargets']) ? l['periodTargets'] : [];
      return {
        id: num(l['id']),
        positionId: num(l['positionId']),
        targetBranchId: optNum(l['targetBranchId']),
        departmentId: num(l['departmentId']),
        divisionId: num(l['divisionId']),
        baselineHeadcount: num(l['baselineHeadcount']),
        baselineAsOfDate: str(l['baselineAsOfDate']),
        targetHeadcount: num(l['targetHeadcount']),
        newHireSlots: num(l['newHireSlots']),
        replacementSlots: num(l['replacementSlots']),
        plannedHiringSlots: num(l['plannedHiringSlots']),
        justification: optStr(l['justification']),
        periodTargets: targetsRaw.map((tRaw) => {
          const t = rec(tRaw);
          return {
            id: num(t['id']),
            fiscalPeriodId: num(t['fiscalPeriodId']),
            newHireSlots: num(t['newHireSlots']),
            replacementSlots: num(t['replacementSlots']),
          };
        }),
      };
    }),
  };
};

export const parseSourcePlan = (raw: unknown): BudgetSourcePlan => {
  const o = rec(raw);
  const periodIds = Array.isArray(o['fiscalPeriodIds'])
    ? o['fiscalPeriodIds'].map((v) => num(v))
    : [];
  const linesRaw = Array.isArray(o['lines']) ? o['lines'] : [];
  return {
    id: num(o['id']),
    planCode: str(o['planCode']),
    fiscalYearId: num(o['fiscalYearId']),
    revisionNumber: num(o['revisionNumber'], 1),
    titleEn: str(o['titleEn']),
    titleAr: str(o['titleAr']),
    fiscalPeriodIds: periodIds,
    lines: linesRaw.map((lineRaw) => {
      const l = rec(lineRaw);
      const targetsRaw = Array.isArray(l['periodTargets']) ? l['periodTargets'] : [];
      return {
        id: num(l['id']),
        positionId: num(l['positionId']),
        targetBranchId: optNum(l['targetBranchId']),
        departmentId: num(l['departmentId']),
        divisionId: num(l['divisionId']),
        baselineHeadcount: num(l['baselineHeadcount']),
        newHireSlots: num(l['newHireSlots']),
        replacementSlots: num(l['replacementSlots']),
        plannedHiringSlots: num(l['plannedHiringSlots']),
        periodTargets: targetsRaw.map((tRaw) => {
          const t = rec(tRaw);
          return {
            fiscalPeriodId: num(t['fiscalPeriodId']),
            newHireSlots: num(t['newHireSlots']),
            replacementSlots: num(t['replacementSlots']),
          };
        }),
      };
    }),
  };
};

export const parseSourcePlansPage = (body: unknown) => parsePage(body, parseSourcePlan);

export const parseWorkforceBudgetListItem = (raw: unknown): WorkforceBudgetListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    budgetCode: str(o['budgetCode']),
    workforcePlanId: num(o['workforcePlanId']),
    fiscalYearId: num(o['fiscalYearId']),
    revisionNumber: num(o['revisionNumber'], 1),
    currencyCode: str(o['currencyCode']),
    status: num(o['status'], 1) as WorkforceBudgetStatus,
    totalAuthorizedHeadcount: num(o['totalAuthorizedHeadcount']),
    totalSalaryBudget: num(o['totalSalaryBudget']),
    totalRecruitmentBudget: num(o['totalRecruitmentBudget']),
    grandTotalBudget: num(o['grandTotalBudget']),
    isEffective: bool(o['isEffective']),
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseWorkforceBudgetPage = (body: unknown) =>
  parsePage(body, parseWorkforceBudgetListItem);

export const parseWorkforceBudgetDetail = (raw: unknown): WorkforceBudgetDetail => {
  const o = rec(raw);
  const linesRaw = Array.isArray(o['lines']) ? o['lines'] : [];
  return {
    ...parseWorkforceBudgetListItem(raw),
    calculationPolicyVersion: str(o['calculationPolicyVersion']),
    decisionReason: optStr(o['decisionReason']),
    lines: linesRaw.map((lineRaw) => {
      const l = rec(lineRaw);
      const allocsRaw = Array.isArray(l['periodAllocations']) ? l['periodAllocations'] : [];
      return {
        workforcePlanLineId: num(l['workforcePlanLineId']),
        authorizedHeadcount: num(l['authorizedHeadcount']),
        allocatedSalaryBudget: num(l['allocatedSalaryBudget']),
        allocatedRecruitmentBudget: num(l['allocatedRecruitmentBudget']),
        periodAllocations: allocsRaw.map((aRaw) => {
          const a = rec(aRaw);
          return {
            fiscalPeriodId: num(a['fiscalPeriodId']),
            targetHeadcount: num(a['targetHeadcount']),
            allocatedSalaryCost: num(a['allocatedSalaryCost']),
            allocatedRecruitmentCost: num(a['allocatedRecruitmentCost']),
          };
        }),
      };
    }),
  };
};

export const parseEnvelopeListItem = (raw: unknown): PositionEnvelopeListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    envelopeCode: str(o['envelopeCode']),
    workforceBudgetId: num(o['workforceBudgetId']),
    fiscalYearId: num(o['fiscalYearId']),
    positionId: num(o['positionId']),
    branchId: optNum(o['branchId']),
    departmentId: num(o['departmentId']),
    divisionId: num(o['divisionId']),
    currencyCode: str(o['currencyCode']),
    authorizedHeadcount: num(o['authorizedHeadcount']),
    reservedHeadcount: num(o['reservedHeadcount']),
    hiredHeadcount: num(o['hiredHeadcount']),
    availableHeadcount: num(o['availableHeadcount']),
    authorizedSalaryBudget: num(o['authorizedSalaryBudget']),
    reservedSalaryBudget: num(o['reservedSalaryBudget']),
    contractedSalaryBudget: num(o['contractedSalaryBudget']),
    availableSalaryBudget: num(o['availableSalaryBudget']),
    createdOn: str(o['createdOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseEnvelopePage = (body: unknown) => parsePage(body, parseEnvelopeListItem);

export const parseEnvelopeDetail = (raw: unknown): PositionEnvelopeDetail => {
  const o = rec(raw);
  return {
    ...parseEnvelopeListItem(raw),
    workforceBudgetLineId: num(o['workforceBudgetLineId']),
    workforcePlanId: num(o['workforcePlanId']),
    workforcePlanLineId: num(o['workforcePlanLineId']),
    calculationPolicyVersion: str(o['calculationPolicyVersion']),
    updatedOn: optStr(o['updatedOn']),
  };
};

export const parseAmendmentListItem = (raw: unknown): EnvelopeAmendmentListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    envelopeId: num(o['envelopeId']),
    envelopeCode: str(o['envelopeCode']),
    additionalHeadcount: num(o['additionalHeadcount']),
    additionalSalaryCost: num(o['additionalSalaryCost']),
    status: num(o['status'], 1) as EnvelopeAmendmentStatus,
    createdOn: str(o['createdOn']),
    updatedOn: optStr(o['updatedOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseAmendmentPage = (body: unknown) => parsePage(body, parseAmendmentListItem);

export const parseAmendmentDetail = (raw: unknown): EnvelopeAmendmentDetail => {
  const o = rec(raw);
  return {
    ...parseAmendmentListItem(raw),
    justification: str(o['justification']),
    decisionReason: optStr(o['decisionReason']),
  };
};

export const parseStaffingRequestListItem = (raw: unknown): StaffingRequestListItem => {
  const o = rec(raw);
  return {
    id: num(o['id']),
    envelopeId: num(o['envelopeId']),
    envelopeCode: str(o['envelopeCode']),
    requestedHeadcount: num(o['requestedHeadcount']),
    estimatedAnnualSalaryPerSlot: num(o['estimatedAnnualSalaryPerSlot']),
    estimatedFiscalYearCostPerSlot: num(o['estimatedFiscalYearCostPerSlot']),
    totalReservedCost: num(o['totalReservedCost']),
    targetStartDate: str(o['targetStartDate']),
    requestType: num(o['requestType'], 1) as StaffingRequestType,
    priority: num(o['priority'], 2) as StaffingRequestPriority,
    status: num(o['status'], 1) as StaffingRequestStatus,
    remainingAllocatable: num(o['remainingAllocatable']),
    remainingToHire: num(o['remainingToHire']),
    createdOn: str(o['createdOn']),
    rowVersion: str(o['rowVersion']),
  };
};

export const parseStaffingRequestPage = (body: unknown) =>
  parsePage(body, parseStaffingRequestListItem);

export const parseStaffingRequestDetail = (raw: unknown): StaffingRequestDetail => {
  const o = rec(raw);
  const closeReason = optNum(o['closeReason']);
  return {
    ...parseStaffingRequestListItem(raw),
    justification: str(o['justification']),
    currencyCode: str(o['currencyCode']),
    calculationPolicyVersion: str(o['calculationPolicyVersion']),
    closeReason: closeReason as StaffingRequestCloseReason | null,
    decisionReason: optStr(o['decisionReason']),
    updatedOn: optStr(o['updatedOn']),
  };
};

export const parseHiringTrace = (body: unknown): HiringTrace => {
  const o = rec(body);
  const nodesRaw = Array.isArray(o['nodes']) ? o['nodes'] : [];
  const edgesRaw = Array.isArray(o['edges']) ? o['edges'] : [];
  return {
    nodes: nodesRaw.map((nRaw) => {
      const n = rec(nRaw);
      return {
        key: str(n['key']),
        kind: str(n['kind']),
        title: str(n['title']),
        status: optStr(n['status']),
        occurredOn: optStr(n['occurredOn']),
        fiscalCost: optNum(n['fiscalCost']),
        currencyCode: optStr(n['currencyCode']),
      };
    }),
    edges: edgesRaw.map((eRaw) => {
      const e = rec(eRaw);
      return {
        fromKey: str(e['fromKey']),
        toKey: str(e['toKey']),
        relation: str(e['relation']),
      };
    }),
  };
};

export const parsePlanCommitmentRow = (raw: unknown): PlanCommitmentRow => {
  const o = rec(raw);
  return {
    fiscalYearId: num(o['fiscalYearId']),
    positionEnvelopeId: num(o['positionEnvelopeId']),
    envelopeCode: str(o['envelopeCode']),
    workforceBudgetId: num(o['workforceBudgetId']),
    budgetCode: str(o['budgetCode']),
    workforcePlanId: num(o['workforcePlanId']),
    planCode: str(o['planCode']),
    positionId: num(o['positionId']),
    branchId: optNum(o['branchId']),
    authorizedHeadcount: num(o['authorizedHeadcount']),
    reservedHeadcount: num(o['reservedHeadcount']),
    hiredHeadcount: num(o['hiredHeadcount']),
    availableHeadcount: num(o['availableHeadcount']),
    authorizedSalaryCost: optNum(o['authorizedSalaryCost']),
    reservedSalaryCost: optNum(o['reservedSalaryCost']),
    contractedSalaryCost: optNum(o['contractedSalaryCost']),
    availableSalaryCost: optNum(o['availableSalaryCost']),
    currencyCode: optStr(o['currencyCode']),
    staffingRequests: num(o['staffingRequests']),
    requisitions: num(o['requisitions']),
    openings: num(o['openings']),
    offers: num(o['offers']),
    hires: num(o['hires']),
  };
};

export const parsePlanCommitmentPage = (body: unknown) => parsePage(body, parsePlanCommitmentRow);

export const planStatusKey = (status: WorkforcePlanStatus): string => {
  switch (status) {
    case 1:
      return 'draft';
    case 2:
      return 'submitted';
    case 3:
      return 'underReview';
    case 4:
      return 'approved';
    case 5:
      return 'rejected';
    case 6:
      return 'superseded';
  }
};

export const budgetStatusKey = (status: WorkforceBudgetStatus): string => {
  switch (status) {
    case 1:
      return 'draft';
    case 2:
      return 'submitted';
    case 3:
      return 'approved';
    case 4:
      return 'rejected';
    case 5:
      return 'superseded';
    case 6:
      return 'closed';
  }
};
