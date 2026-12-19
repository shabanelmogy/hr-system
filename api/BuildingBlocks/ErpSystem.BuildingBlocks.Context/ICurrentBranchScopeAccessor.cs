namespace ErpSystem.BuildingBlocks.Context;

/// <summary>
/// Allows background jobs and tests to apply an explicit async-local branch scope
/// override and restore the previous scope on dispose.
/// </summary>
public interface ICurrentBranchScopeAccessor
{
    IDisposable BeginBranchScope(BranchScopeSnapshot scope);
}
