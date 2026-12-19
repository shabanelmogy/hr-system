namespace ErpSystem.BuildingBlocks.Context;

/// <summary>
/// Cached per-(tenant, company, user) resolver for server-side branch access scopes.
/// </summary>
public interface IUserBranchScopeResolver
{
    BranchScopeSnapshot Resolve(string tenantId, int companyId, string userId);

    Task<BranchScopeSnapshot> ResolveAsync(
        string tenantId,
        int companyId,
        string userId,
        CancellationToken cancellationToken = default);

    void Invalidate(string tenantId, int companyId, string userId);
}
