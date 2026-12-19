namespace ErpSystem.BuildingBlocks.Context;

/// <summary>
/// Immutable branch-access scope snapshot for a user within a tenant company.
/// Under <c>D-014</c>, restricted scopes deny <c>null</c> (company-level) branch ids.
/// </summary>
public sealed class BranchScopeSnapshot
{
    private readonly HashSet<int> _allowedSet;

    private BranchScopeSnapshot(bool isAllBranches, IReadOnlyCollection<int> allowedBranchIds)
    {
        IsAllBranches = isAllBranches;
        AllowedBranchIds = allowedBranchIds;
        _allowedSet = isAllBranches ? [] : allowedBranchIds.ToHashSet();
    }

    public static BranchScopeSnapshot AllBranches { get; } = new(true, []);

    public bool IsAllBranches { get; }

    public IReadOnlyCollection<int> AllowedBranchIds { get; }

    public static BranchScopeSnapshot Restricted(IEnumerable<int> branchIds)
    {
        ArgumentNullException.ThrowIfNull(branchIds);
        var normalized = branchIds
            .Where(id => id > 0)
            .Distinct()
            .Order()
            .ToArray();
        return new BranchScopeSnapshot(false, normalized);
    }

    public bool Allows(int? branchId) =>
        IsAllBranches || (branchId.HasValue && _allowedSet.Contains(branchId.Value));
}
