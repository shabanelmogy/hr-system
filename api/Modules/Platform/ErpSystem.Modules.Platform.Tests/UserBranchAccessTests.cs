using System.Security.Claims;
using ErpSystem.BuildingBlocks.Context;
using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.BuildingBlocks.Modularity;
using ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;
using ErpSystem.Modules.Platform.Contracts.Authorization;
using ErpSystem.Modules.Platform.Domain.Companies.Entities;
using ErpSystem.Modules.Platform.Domain.Security.Users.Entities;
using ErpSystem.Modules.Platform.Infrastructure;
using ErpSystem.Modules.Platform.Infrastructure.Features.Security.Authentication.Services;
using ErpSystem.Modules.Platform.Infrastructure.Features.Security.Authorization;
using ErpSystem.Modules.Platform.Infrastructure.Features.Security.Authorization.Services;
using ErpSystem.Modules.Platform.Infrastructure.Features.Security.UserBranchAccess;
using ErpSystem.Modules.Platform.Infrastructure.Identity;
using ErpSystem.Modules.Platform.Infrastructure.Realtime;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Localization;

namespace ErpSystem.Modules.Platform.Tests;

public sealed class UserBranchAccessTests
{
    [Fact]
    public void Aggregate_EnforcesModeAndRevisionInvariants()
    {
        var access = new UserBranchAccess("tenant", 1, "user-1");
        Assert.Equal(UserBranchAccessMode.AllBranches, access.Mode);
        Assert.Equal(0, access.Revision);

        Assert.Throws<ArgumentException>(() =>
            access.Replace(UserBranchAccessMode.SelectedBranches, [], 0));

        Assert.True(access.Replace(UserBranchAccessMode.SelectedBranches, [5, 2, 5], 0));
        Assert.Equal(1, access.Revision);
        Assert.Equal([2, 5], access.Branches.Select(b => b.BranchId).ToArray());

        Assert.False(access.Replace(UserBranchAccessMode.SelectedBranches, [2, 5], 1));
        Assert.Equal(1, access.Revision);

        Assert.Throws<InvalidOperationException>(() =>
            access.Replace(UserBranchAccessMode.AllBranches, [], 0));

        Assert.True(access.Replace(UserBranchAccessMode.AllBranches, [9], 1));
        Assert.Equal(2, access.Revision);
        Assert.Empty(access.Branches);
    }

    [Fact]
    public async Task Store_DefaultsAllBranches_SavesValidatesInvalidatesAndDetectsConflict()
    {
        await using var fixture = await Fixture.CreateAsync();

        var initial = await fixture.Store.GetAsync("target", "tenant", 1);
        Assert.NotNull(initial);
        Assert.Equal("AllBranches", initial.Mode);
        Assert.Equal(0, initial.Revision);
        Assert.Equal(2, initial.AvailableBranches.Count);

        var resolvedInitial = await fixture.Resolver.ResolveAsync("tenant", 1, "target");
        Assert.True(resolvedInitial.IsAllBranches);

        var saveResult = await fixture.Store.ReplaceAsync(
            "target",
            "tenant",
            1,
            new ReplaceUserBranchAccessRequest("SelectedBranches", [fixture.Branch1Id], 0));
        Assert.True(saveResult.IsSuccess);
        Assert.True(saveResult.Value.Changed);
        Assert.Equal(1, saveResult.Value.Revision);
        Assert.Single(await fixture.Db.SecurityAuditEvents.ToArrayAsync());

        var resolvedRestricted = await fixture.Resolver.ResolveAsync("tenant", 1, "target");
        Assert.False(resolvedRestricted.IsAllBranches);
        Assert.True(resolvedRestricted.Allows(fixture.Branch1Id));
        Assert.False(resolvedRestricted.Allows(fixture.Branch2Id));
        Assert.False(resolvedRestricted.Allows(null));

        var conflict = await fixture.Store.ReplaceAsync(
            "target",
            "tenant",
            1,
            new ReplaceUserBranchAccessRequest("AllBranches", [], 0));
        Assert.True(conflict.IsFailure);
        Assert.Equal("UserBranchAccess.Conflict", conflict.Error.Code);

        var foreignBranch = await fixture.Store.ReplaceAsync(
            "target",
            "tenant",
            1,
            new ReplaceUserBranchAccessRequest("SelectedBranches", [99999], 1));
        Assert.True(foreignBranch.IsFailure);
        Assert.Equal("UserBranchAccess.Invalid", foreignBranch.Error.Code);
    }

    [Fact]
    public async Task PlatformDbContext_FiltersBranchesAndBlocksOutOfScopeWrites()
    {
        await using var fixture = await Fixture.CreateAsync();
        var restrictedScope = new StaticBranchScope(BranchScopeSnapshot.Restricted([fixture.Branch1Id]));

        await using var restrictedDb = new PlatformDbContext(
            fixture.Options,
            fixture.Actor,
            restrictedScope);

        var visible = await restrictedDb.Branches.ToListAsync();
        Assert.Single(visible);
        Assert.Equal(fixture.Branch1Id, visible[0].Id);

        restrictedDb.Branches.Add(new Branch(
            "B3",
            "Branch 3",
            "فرع 3",
            "Africa/Cairo",
            new DateOnly(2025, 1, 1)));
        await Assert.ThrowsAsync<BranchScopeViolationException>(() => restrictedDb.SaveChangesAsync());
    }

    [Fact]
    public void RealtimeGroups_IsolateRestrictedUsersByBranch()
    {
        var identity = new ClaimsIdentity([
            new Claim(PermissionClaimNames.Permission, PlatformPermissions.ViewBranches),
            new Claim(ClaimTypes.Role, PlatformRoleNames.BranchAdmin)
        ]);
        var principal = new ClaimsPrincipal(identity);
        var known = new HashSet<string>([PlatformPermissions.ViewBranches], StringComparer.Ordinal);

        var restrictedGroups = GeneralHub.ResolveGroups(
            principal,
            "user-1",
            "tenant",
            1,
            known,
            BranchScopeSnapshot.Restricted([10]));

        Assert.Contains(GeneralHubGroups.ForBranchPermission("tenant", 1, 10, PlatformPermissions.ViewBranches), restrictedGroups);
        Assert.DoesNotContain(GeneralHubGroups.ForBranchPermission("tenant", 1, 20, PlatformPermissions.ViewBranches), restrictedGroups);
        Assert.DoesNotContain(GeneralHubGroups.ForAllBranchesPermission("tenant", 1, PlatformPermissions.ViewBranches), restrictedGroups);
        Assert.Contains(GeneralHubGroups.ForRole(PlatformRoleNames.BranchAdmin), restrictedGroups);

        var allGroups = GeneralHub.ResolveGroups(
            principal,
            "user-2",
            "tenant",
            1,
            known,
            BranchScopeSnapshot.AllBranches);
        Assert.Contains(GeneralHubGroups.ForAllBranchesPermission("tenant", 1, PlatformPermissions.ViewBranches), allGroups);
    }

    [Fact]
    public void CurrentBranchScope_BeginBranchScope_OverridesAndRestores()
    {
        var executionContext = new FakeExecutionContext();
        var resolver = new StubResolver(BranchScopeSnapshot.AllBranches);
        var accessor = new CurrentBranchScope(resolver, executionContext);

        Assert.True(accessor.IsAllBranches);
        using (accessor.BeginBranchScope(BranchScopeSnapshot.Restricted([7])))
        {
            Assert.False(accessor.IsAllBranches);
            Assert.True(accessor.Allows(7));
            Assert.False(accessor.Allows(8));
            Assert.False(accessor.Allows(null));
        }
        Assert.True(accessor.IsAllBranches);
    }

    private sealed class Fixture : IAsyncDisposable
    {
        public required DbContextOptions<PlatformDbContext> Options { get; init; }
        public required PlatformDbContext Db { get; init; }
        public required UserBranchAccessStore Store { get; init; }
        public required UserBranchScopeCache Resolver { get; init; }
        public required ICurrentActor Actor { get; init; }
        public required ServiceProvider Provider { get; init; }
        public int Branch1Id { get; init; }
        public int Branch2Id { get; init; }

        public static async Task<Fixture> CreateAsync()
        {
            var dbName = Guid.NewGuid().ToString("N");
            var options = new DbContextOptionsBuilder<PlatformDbContext>()
                .UseInMemoryDatabase(dbName)
                .Options;
            var actor = new TestActor();
            var services = new ServiceCollection();
            services.AddMemoryCache();
            services.AddScoped<ICurrentActor>(_ => actor);
            services.AddScoped(_ => new PlatformDbContext(options, actor));
            var provider = services.BuildServiceProvider();

            var db = new PlatformDbContext(options, actor);
            db.Companies.Add(new PlatformCompany("tenant", "ONE", "One", "واحد", "EGP", "Africa/Cairo", DateTime.UtcNow));
            db.Users.AddRange(
                new PlatformApplicationUser { Id = "actor", UserName = "admin", SecurityStamp = "s1" },
                new PlatformApplicationUser { Id = "target", UserName = "target", SecurityStamp = "s2" });
            foreach (var userId in new[] { "actor", "target" })
            {
                db.UserTenantAccesses.Add(new PlatformUserTenantAccess { TenantId = "tenant", UserId = userId });
                db.UserCompanyAccesses.Add(new PlatformUserCompanyAccess { TenantId = "tenant", CompanyId = 1, UserId = userId });
            }
            var branch1 = new Branch("B1", "Branch 1", "فرع 1", "Africa/Cairo", new DateOnly(2025, 1, 1));
            var branch2 = new Branch("B2", "Branch 2", "فرع 2", "Africa/Cairo", new DateOnly(2025, 1, 1));
            db.Branches.AddRange(branch1, branch2);
            await db.SaveChangesAsync();

            var resolver = new UserBranchScopeCache(
                provider.GetRequiredService<IMemoryCache>(),
                provider.GetRequiredService<IServiceScopeFactory>());
            var store = new UserBranchAccessStore(
                db,
                actor,
                new AuthCompanyAccessService(db, actor),
                new RoleLockResourceFactory(),
                resolver,
                TimeProvider.System,
                new UserBranchAccessErrors(new KeyLocalizer()));

            return new Fixture
            {
                Options = options,
                Db = db,
                Store = store,
                Resolver = resolver,
                Actor = actor,
                Provider = provider,
                Branch1Id = branch1.Id,
                Branch2Id = branch2.Id
            };
        }

        public async ValueTask DisposeAsync()
        {
            await Db.DisposeAsync();
            await Provider.DisposeAsync();
        }
    }

    private sealed class TestActor : ICurrentActor
    {
        public string? UserId => "actor";
        public string? TenantId => "tenant";
        public int? CompanyId => 1;
    }

    private sealed class FakeExecutionContext : ICurrentExecutionContext
    {
        public string? UserId => "user-1";
        public string? TenantId => "tenant";
        public int? CompanyId => 1;
    }

    private sealed class StubResolver(BranchScopeSnapshot snapshot) : IUserBranchScopeResolver
    {
        public BranchScopeSnapshot Resolve(string tenantId, int companyId, string userId) => snapshot;
        public Task<BranchScopeSnapshot> ResolveAsync(string tenantId, int companyId, string userId, CancellationToken cancellationToken = default) =>
            Task.FromResult(snapshot);
        public void Invalidate(string tenantId, int companyId, string userId) { }
    }

    private sealed class StaticBranchScope(BranchScopeSnapshot snapshot) : ICurrentBranchScope
    {
        public bool IsAllBranches => snapshot.IsAllBranches;
        public IReadOnlyCollection<int> AllowedBranchIds => snapshot.AllowedBranchIds;
        public bool Allows(int? branchId) => snapshot.Allows(branchId);
    }

    private sealed class KeyLocalizer : IStringLocalizer<UserBranchAccessErrors>
    {
        public LocalizedString this[string name] => new(name, name);
        public LocalizedString this[string name, params object[] arguments] => new(name, name);
        public IEnumerable<LocalizedString> GetAllStrings(bool includeParentCultures) => [];
    }
}
