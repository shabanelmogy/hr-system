using ErpSystem.BuildingBlocks.Context;
using ErpSystem.Modules.Platform.Contracts.Branches;
using ErpSystem.Modules.Platform.Domain.Companies.Entities;

namespace ErpSystem.Modules.Platform.Infrastructure.Features.Branches;

internal sealed class PlatformBranchDirectory(
    PlatformDbContext context,
    ICurrentActor currentActor,
    ICurrentBranchScope? currentBranchScope = null) : IBranchDirectory
{
    public async Task<bool> IsActiveAsync(int branchId, CancellationToken cancellationToken = default)
    {
        if (branchId <= 0 || !HasCompanyScope() || (currentBranchScope is not null && !currentBranchScope.Allows(branchId)))
            return false;

        return await context.Branches
            .AsNoTracking()
            .AnyAsync(
                branch => branch.Id == branchId && branch.IsActive && !branch.IsDeleted,
                cancellationToken);
    }

    public async Task<IReadOnlyList<BranchDirectoryItem>> ListActiveAsync(
        CancellationToken cancellationToken = default)
    {
        if (!HasCompanyScope())
            return [];

        return await context.Branches
            .AsNoTracking()
            .Where(branch => branch.IsActive && !branch.IsDeleted)
            .OrderBy(branch => branch.NameEn)
            .ThenBy(branch => branch.Id)
            .Select(branch => ToDirectoryItem(branch))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<int, BranchDirectoryItem>> GetByIdsAsync(
        IReadOnlyCollection<int> branchIds,
        CancellationToken cancellationToken = default)
    {
        if (branchIds.Count == 0 || !HasCompanyScope())
            return new Dictionary<int, BranchDirectoryItem>();

        var distinctIds = branchIds.Where(id => id > 0).Distinct().ToArray();
        if (distinctIds.Length == 0)
            return new Dictionary<int, BranchDirectoryItem>();

        var items = await context.Branches
            .AsNoTracking()
            .Where(branch => distinctIds.Contains(branch.Id))
            .Select(branch => ToDirectoryItem(branch))
            .ToListAsync(cancellationToken);

        return items.ToDictionary(item => item.Id);
    }

    public async Task<IReadOnlyList<int>> SearchIdsAsync(
        string searchTerm,
        string searchOperator,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(searchTerm) || !HasCompanyScope())
            return [];

        var search = searchTerm.Trim().ToUpperInvariant();
        var op = (searchOperator ?? "contains").ToUpperInvariant();
        var negative = op is "DOESNOTCONTAIN" or "DOESNOTEQUAL";

        var items = await context.Branches
            .AsNoTracking()
            .Select(branch => new { branch.Id, branch.BranchCode, branch.NameEn, branch.NameAr })
            .ToListAsync(cancellationToken);

        return items
            .Where(branch => negative
                ? Matches(branch.NameEn, search, op) &&
                  Matches(branch.NameAr, search, op) &&
                  Matches(branch.BranchCode, search, op)
                : Matches(branch.NameEn, search, op) ||
                  Matches(branch.NameAr, search, op) ||
                  Matches(branch.BranchCode, search, op))
            .Select(branch => branch.Id)
            .ToArray();
    }

    private bool HasCompanyScope() =>
        !string.IsNullOrWhiteSpace(currentActor.TenantId) && currentActor.CompanyId is > 0;

    private static BranchDirectoryItem ToDirectoryItem(Branch branch) =>
        new(
            branch.Id,
            branch.BranchCode,
            branch.NameEn,
            branch.NameAr,
            branch.TimeZoneId,
            branch.OpenedOn,
            branch.ClosedOn,
            branch.IsHeadquarters,
            branch.IsActive,
            branch.IsDeleted);

    private static bool Matches(string? value, string search, string op)
    {
        var normalized = (value ?? string.Empty).ToUpperInvariant();
        return op switch
        {
            "EQUALS" or "DOESNOTEQUAL" => op == "EQUALS"
                ? string.Equals(normalized, search, StringComparison.Ordinal)
                : !string.Equals(normalized, search, StringComparison.Ordinal),
            "STARTSWITH" => normalized.StartsWith(search, StringComparison.Ordinal),
            "ENDSWITH" => normalized.EndsWith(search, StringComparison.Ordinal),
            "DOESNOTCONTAIN" => !normalized.Contains(search, StringComparison.Ordinal),
            _ => normalized.Contains(search, StringComparison.Ordinal)
        };
    }
}
