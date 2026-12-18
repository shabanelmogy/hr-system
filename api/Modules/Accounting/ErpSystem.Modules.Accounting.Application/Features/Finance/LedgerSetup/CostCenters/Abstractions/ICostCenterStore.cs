using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Queries;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Abstractions;

public interface ICostCenterStore
{
    Task<PageResponse<CostCenterResponse>> GetPageAsync(GetCostCentersQuery query, CancellationToken cancellationToken);
    Task<IReadOnlyList<CostCenterLookupResponse>> GetLookupAsync(CancellationToken cancellationToken);
    Task<CostCenterResponse?> GetByIdAsync(int id, CancellationToken cancellationToken);
    Task<Result<CostCenterResponse>> CreateAsync(CostCenterMutationRequest request, CancellationToken cancellationToken);
    Task<Result<CostCenterBulkCreateResponse>> CreateBulkAsync(
        IReadOnlyList<CostCenterMutationRequest> requests,
        CancellationToken cancellationToken);
    Task<Result<CostCenterResponse>> UpdateAsync(int id, CostCenterMutationRequest request, CancellationToken cancellationToken);
    Task<Result> ArchiveAsync(int id, CancellationToken cancellationToken);
    Task<Result> RestoreAsync(int id, CancellationToken cancellationToken);
}
