using ErpSystem.BuildingBlocks.Context;
using ErpSystem.Modules.Platform.Domain.Security.Users.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;

namespace ErpSystem.Modules.Platform.Infrastructure.Features.Security.UserBranchAccess;

/// <summary>
/// Singleton cached resolver for per-(tenant, company, user) branch access scopes.
/// Uses <see cref="IServiceScopeFactory"/> to query <see cref="PlatformDbContext"/>
/// without creating circular DI dependencies.
/// </summary>
public sealed class UserBranchScopeCache(
    IMemoryCache cache,
    IServiceScopeFactory scopeFactory) : IUserBranchScopeResolver
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public BranchScopeSnapshot Resolve(string tenantId, int companyId, string userId)
    {
        if (string.IsNullOrWhiteSpace(tenantId) ||
            companyId <= 0 ||
            string.IsNullOrWhiteSpace(userId))
        {
            return BranchScopeSnapshot.AllBranches;
        }

        var key = BuildCacheKey(tenantId, companyId, userId);
        if (cache.TryGetValue<BranchScopeSnapshot>(key, out var cached) && cached is not null)
            return cached;

        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<PlatformDbContext>();
        var record = db.UserBranchAccesses.IgnoreQueryFilters().AsNoTracking()
            .Include(item => item.Branches)
            .SingleOrDefault(item =>
                item.TenantId == tenantId &&
                item.CompanyId == companyId &&
                item.UserId == userId);

        var snapshot = ToSnapshot(record);
        cache.Set(key, snapshot, CacheDuration);
        return snapshot;
    }

    public async Task<BranchScopeSnapshot> ResolveAsync(
        string tenantId,
        int companyId,
        string userId,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(tenantId) ||
            companyId <= 0 ||
            string.IsNullOrWhiteSpace(userId))
        {
            return BranchScopeSnapshot.AllBranches;
        }

        var key = BuildCacheKey(tenantId, companyId, userId);
        if (cache.TryGetValue<BranchScopeSnapshot>(key, out var cached) && cached is not null)
            return cached;

        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<PlatformDbContext>();
        var record = await db.UserBranchAccesses.IgnoreQueryFilters().AsNoTracking()
            .Include(item => item.Branches)
            .SingleOrDefaultAsync(
                item => item.TenantId == tenantId &&
                        item.CompanyId == companyId &&
                        item.UserId == userId,
                cancellationToken);

        var snapshot = ToSnapshot(record);
        cache.Set(key, snapshot, CacheDuration);
        return snapshot;
    }

    public void Invalidate(string tenantId, int companyId, string userId)
    {
        if (string.IsNullOrWhiteSpace(tenantId) ||
            companyId <= 0 ||
            string.IsNullOrWhiteSpace(userId))
        {
            return;
        }

        cache.Remove(BuildCacheKey(tenantId, companyId, userId));
    }

    private static BranchScopeSnapshot ToSnapshot(Domain.Security.Users.Entities.UserBranchAccess? record) =>
        record is null || record.Mode == UserBranchAccessMode.AllBranches
            ? BranchScopeSnapshot.AllBranches
            : BranchScopeSnapshot.Restricted(record.Branches.Select(item => item.BranchId));

    private static string BuildCacheKey(string tenantId, int companyId, string userId) =>
        $"branch-scope:{tenantId.Trim()}:{companyId}:{userId.Trim()}";
}

/// <summary>
/// Scoped accessor resolving the current actor's branch scope once per request,
/// honoring explicit async-local overrides established by background jobs or tests.
/// </summary>
public sealed class CurrentBranchScope(
    IUserBranchScopeResolver resolver,
    ICurrentExecutionContext? executionContext = null) :
    ICurrentBranchScope,
    ICurrentBranchScopeAccessor
{
    private readonly AsyncLocal<BranchScopeSnapshot?> _override = new();
    private string? _resolvedKey;
    private BranchScopeSnapshot? _resolved;

    public bool IsAllBranches => Current.IsAllBranches;

    public IReadOnlyCollection<int> AllowedBranchIds => Current.AllowedBranchIds;

    public bool Allows(int? branchId) => Current.Allows(branchId);

    public IDisposable BeginBranchScope(BranchScopeSnapshot scope)
    {
        ArgumentNullException.ThrowIfNull(scope);
        var previous = _override.Value;
        _override.Value = scope;
        return new ScopeRestore(() => _override.Value = previous);
    }

    private BranchScopeSnapshot Current
    {
        get
        {
            if (_override.Value is not null)
                return _override.Value;

            if (executionContext is null)
                return BranchScopeSnapshot.AllBranches;

            var tenantId = executionContext.TenantId;
            var companyId = executionContext.CompanyId;
            var userId = executionContext.UserId;

            if (string.IsNullOrWhiteSpace(tenantId) ||
                companyId is not > 0 ||
                string.IsNullOrWhiteSpace(userId))
            {
                return BranchScopeSnapshot.AllBranches;
            }

            var key = $"{tenantId}:{companyId.Value}:{userId}";
            if (_resolved is not null && string.Equals(_resolvedKey, key, StringComparison.Ordinal))
                return _resolved;

            _resolvedKey = key;
            _resolved = resolver.Resolve(tenantId, companyId.Value, userId);
            return _resolved;
        }
    }

    private sealed class ScopeRestore(Action restore) : IDisposable
    {
        private Action? _restore = restore;
        public void Dispose() => Interlocked.Exchange(ref _restore, null)?.Invoke();
    }
}
