namespace ErpSystem.Modules.Platform.Contracts.Branches;

/// <summary>Read-only branch projection published by Platform for consumer modules.</summary>
public sealed record BranchDirectoryItem(
    int Id,
    string BranchCode,
    string NameEn,
    string NameAr,
    string TimeZoneId,
    DateOnly OpenedOn,
    DateOnly? ClosedOn,
    bool IsHeadquarters,
    bool IsActive,
    bool IsDeleted);

/// <summary>Company-scoped branch directory contract owned by Platform.</summary>
public interface IBranchDirectory
{
    Task<bool> IsActiveAsync(int branchId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<BranchDirectoryItem>> ListActiveAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyDictionary<int, BranchDirectoryItem>> GetByIdsAsync(
        IReadOnlyCollection<int> branchIds,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<int>> SearchIdsAsync(
        string searchTerm,
        string searchOperator,
        CancellationToken cancellationToken = default);
}

/// <summary>Integration event emitted when a company branch is archived.</summary>
public sealed record BranchArchivedEvent(
    string TenantId,
    int CompanyId,
    int BranchId,
    string BranchCode,
    string NameEn,
    string NameAr,
    DateTime OccurredOnUtc);

/// <summary>Integration event emitted when a company branch is restored.</summary>
public sealed record BranchRestoredEvent(
    string TenantId,
    int CompanyId,
    int BranchId,
    string BranchCode,
    string NameEn,
    string NameAr,
    DateTime OccurredOnUtc);
