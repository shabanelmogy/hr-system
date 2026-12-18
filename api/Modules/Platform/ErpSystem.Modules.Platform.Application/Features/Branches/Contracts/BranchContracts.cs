using ErpSystem.Modules.Platform.Application.Features.Branches.Queries;

namespace ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;

public sealed record BranchItem(
    int Id,
    string Code,
    string NameEn,
    string NameAr,
    bool IsDeleted,
    DateTime CreatedOn,
    DateTime? UpdatedOn,
    string TimeZoneId,
    DateOnly OpenedOn,
    DateOnly? ClosedOn,
    string? Email,
    string? Phone,
    bool IsHeadquarters,
    bool IsOperationallyActive);

public sealed record BranchLookupItem(
    int Id,
    string Code,
    string NameEn,
    string NameAr);

public sealed record BranchMutationRequest(
    string Code,
    string NameEn,
    string NameAr,
    string? TimeZoneId = null,
    DateOnly? OpenedOn = null,
    string? Email = null,
    string? Phone = null,
    bool IsHeadquarters = false);

public sealed record BranchBulkCreateRequest(IReadOnlyList<BranchMutationRequest> Items);

public sealed record BranchBulkCreateResponse(int CreatedCount);

public sealed record CloseBranchRequest(DateOnly ClosedOn);

public interface IBranchStore
{
    Task<PageResponse<BranchItem>> GetPageAsync(GetBranchesQuery query, CancellationToken cancellationToken);
    Task<IReadOnlyList<BranchLookupItem>> GetLookupAsync(CancellationToken cancellationToken);
    Task<BranchItem?> GetAsync(int id, CancellationToken cancellationToken);
    Task<Result<BranchItem>> CreateAsync(BranchMutationRequest request, CancellationToken cancellationToken);
    Task<Result<BranchBulkCreateResponse>> CreateBulkAsync(
        IReadOnlyList<BranchMutationRequest> requests,
        CancellationToken cancellationToken);
    Task<Result<BranchItem>> UpdateAsync(int id, BranchMutationRequest request, CancellationToken cancellationToken);
    Task<Result> ArchiveAsync(int id, CancellationToken cancellationToken);
    Task<Result> RestoreAsync(int id, CancellationToken cancellationToken);
    Task<Result<BranchItem>> CloseAsync(int id, DateOnly closedOn, CancellationToken cancellationToken);
    Task<Result<BranchItem>> ReopenAsync(int id, CancellationToken cancellationToken);
}
