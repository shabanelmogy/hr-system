namespace ErpSystem.BuildingBlocks.Domain.Abstractions;

/// <summary>
/// Marks an entity that belongs directly to a required company branch.
/// Automatic query filters and fail-closed save guards enforce <c>D-008</c>.
/// </summary>
public interface IBranchScoped
{
    int BranchId { get; }
}

/// <summary>
/// Marks an entity that belongs optionally to a company branch.
/// Under <c>D-014</c>, records with <c>BranchId == null</c> are completely
/// hidden on reads and forbidden on writes for branch-restricted actors.
/// </summary>
public interface IOptionalBranchScoped
{
    int? BranchId { get; }
}
