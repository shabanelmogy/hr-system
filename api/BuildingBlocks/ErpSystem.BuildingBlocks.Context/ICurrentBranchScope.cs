namespace ErpSystem.BuildingBlocks.Context;

/// <summary>
/// Server-resolved branch access scope for the current execution context.
/// </summary>
public interface ICurrentBranchScope
{
    bool IsAllBranches { get; }

    IReadOnlyCollection<int> AllowedBranchIds { get; }

    bool Allows(int? branchId);
}
