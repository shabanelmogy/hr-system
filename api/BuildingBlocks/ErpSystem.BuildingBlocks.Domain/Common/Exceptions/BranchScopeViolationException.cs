namespace ErpSystem.BuildingBlocks.Domain.Exceptions;

/// <summary>
/// Thrown when a branch-restricted actor attempts to access or modify a record
/// outside their allowed branch scope (or a company-level <c>BranchId = null</c>
/// record under <c>D-014</c>).
/// </summary>
public sealed class BranchScopeViolationException(string message) : Exception(message)
{
    public string Code => "BranchScope.Forbidden";
}
