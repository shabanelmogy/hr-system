namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;

public sealed record CostCenterResponse(
    int Id,
    string Code,
    string NameEn,
    string NameAr,
    bool IsDeleted,
    DateTime CreatedOn,
    DateTime? UpdatedOn,
    string? DescriptionEn,
    string? DescriptionAr,
    int? ParentCostCenterId,
    string? ParentNameEn,
    string? ParentNameAr,
    int? ManagerId);

public sealed record CostCenterLookupResponse(
    int Id,
    string Code,
    string NameEn,
    string NameAr);

public sealed record CostCenterMutationRequest(
    string Code,
    string NameEn,
    string NameAr,
    string? DescriptionEn = null,
    string? DescriptionAr = null,
    int? ParentCostCenterId = null,
    int? ManagerId = null);

public sealed record CostCenterBulkCreateRequest(IReadOnlyList<CostCenterMutationRequest> Items);

public sealed record CostCenterBulkCreateResponse(int CreatedCount);
