using System.Reflection;
using ErpSystem.BuildingBlocks.Authorization;
using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;
using ErpSystem.Modules.Platform.Application.Features.Branches.Queries;
using ErpSystem.Modules.Platform.Contracts.Branches;
using ErpSystem.Modules.Platform.Domain.Companies.Entities;
using ErpSystem.Modules.Platform.Infrastructure;
using ErpSystem.Modules.Platform.Infrastructure.Features.Branches;
using ErpSystem.Modules.Platform.Presentation.Features.Platform.Branches.V1;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Platform.Tests;

public sealed class PlatformBranchTests
{
    [Fact]
    public void Domain_BranchNormalizesCodeAndEnforcesClosureDateInvariant()
    {
        var branch = new Branch("cai-hq", "Cairo", "القاهرة", "Africa/Cairo", new DateOnly(2026, 2, 1));
        Assert.Equal("CAI-HQ", branch.BranchCode);
        Assert.True(branch.IsActive);

        Assert.Throws<DomainRuleException>(() => branch.Close(new DateOnly(2026, 1, 31)));

        branch.Close(new DateOnly(2026, 6, 30));
        Assert.False(branch.IsActive);
        Assert.Equal(new DateOnly(2026, 6, 30), branch.ClosedOn);

        Assert.Throws<DomainRuleException>(() =>
            branch.UpdateIdentity("cai-hq", "Cairo", "القاهرة", "Africa/Cairo", new DateOnly(2026, 7, 1)));

        branch.Reopen();
        Assert.True(branch.IsActive);
        Assert.Null(branch.ClosedOn);
    }

    [Fact]
    public async Task Store_SupportsCrudDuplicatesSingleHeadquartersArchiveGuardAndCloseReopen()
    {
        var databaseName = Guid.NewGuid().ToString("N");
        await using var context = CreateContext(databaseName, new TestActor("admin-1", "tenant-1", 11));
        var store = new BranchStore(context, new TestActor("admin-1", "tenant-1", 11), TimeProvider.System);

        var hqCreate = await store.CreateAsync(
            new BranchMutationRequest("hq", "Cairo HQ", "المقر الرئيسي", "Africa/Cairo", new DateOnly(2026, 1, 1), IsHeadquarters: true),
            CancellationToken.None);
        Assert.True(hqCreate.IsSuccess);
        Assert.True(hqCreate.Value.IsHeadquarters);

        var secondHq = await store.CreateAsync(
            new BranchMutationRequest("alex", "Alexandria", "الإسكندرية", IsHeadquarters: true),
            CancellationToken.None);
        Assert.True(secondHq.IsFailure);
        Assert.Equal("Branches.HeadquartersExists", secondHq.Error.Code);

        var duplicateCode = await store.CreateAsync(
            new BranchMutationRequest("HQ", "Other", "أخرى"),
            CancellationToken.None);
        Assert.True(duplicateCode.IsFailure);
        Assert.Equal("Branches.DuplicateCode", duplicateCode.Error.Code);

        var secondaryCreate = await store.CreateAsync(
            new BranchMutationRequest("giza", "Giza Branch", "فرع الجيزة", "Africa/Cairo", new DateOnly(2026, 2, 1)),
            CancellationToken.None);
        Assert.True(secondaryCreate.IsSuccess);

        var archiveHq = await store.ArchiveAsync(hqCreate.Value.Id, CancellationToken.None);
        Assert.True(archiveHq.IsFailure);
        Assert.Equal("Branches.CannotArchiveOnlyHeadquarters", archiveHq.Error.Code);

        var closeResult = await store.CloseAsync(secondaryCreate.Value.Id, new DateOnly(2026, 3, 1), CancellationToken.None);
        Assert.True(closeResult.IsSuccess);
        Assert.False(closeResult.Value.IsOperationallyActive);
        Assert.Equal(new DateOnly(2026, 3, 1), closeResult.Value.ClosedOn);

        var reopenResult = await store.ReopenAsync(secondaryCreate.Value.Id, CancellationToken.None);
        Assert.True(reopenResult.IsSuccess);
        Assert.True(reopenResult.Value.IsOperationallyActive);
        Assert.Null(reopenResult.Value.ClosedOn);

        var archiveSecondary = await store.ArchiveAsync(secondaryCreate.Value.Id, CancellationToken.None);
        Assert.True(archiveSecondary.IsSuccess);

        var restoreSecondary = await store.RestoreAsync(secondaryCreate.Value.Id, CancellationToken.None);
        Assert.True(restoreSecondary.IsSuccess);

        var page = await store.GetPageAsync(new GetBranchesQuery { Status = "active" }, CancellationToken.None);
        Assert.Equal(2, page.Items.Count);
    }

    [Fact]
    public async Task DirectoryAndScope_IsolateCompaniesAndFailClosedWithoutCompany()
    {
        var databaseName = Guid.NewGuid().ToString("N");

        await using (var first = CreateContext(databaseName, new TestActor("admin-1", "tenant-1", 11)))
        {
            var firstStore = new BranchStore(first, new TestActor("admin-1", "tenant-1", 11), TimeProvider.System);
            var created = await firstStore.CreateAsync(
                new BranchMutationRequest("CAI", "Cairo", "القاهرة"),
                CancellationToken.None);
            Assert.True(created.IsSuccess);

            var secondBranch = await firstStore.CreateAsync(
                new BranchMutationRequest("ALX", "Alexandria", "الإسكندرية", "Africa/Cairo", new DateOnly(2026, 1, 1)),
                CancellationToken.None);
            Assert.True(secondBranch.IsSuccess);
            var closed = await firstStore.CloseAsync(secondBranch.Value.Id, new DateOnly(2026, 4, 1), CancellationToken.None);
            Assert.True(closed.IsSuccess);

            var directory = new PlatformBranchDirectory(first, new TestActor("admin-1", "tenant-1", 11));
            Assert.True(await directory.IsActiveAsync(created.Value.Id));
            Assert.False(await directory.IsActiveAsync(secondBranch.Value.Id));

            var active = await directory.ListActiveAsync();
            Assert.Single(active);
            Assert.Equal("CAI", active[0].BranchCode);

            var lookup = await directory.GetByIdsAsync([created.Value.Id, secondBranch.Value.Id]);
            Assert.Equal(2, lookup.Count);

            var matching = await directory.SearchIdsAsync("Cairo", "contains");
            Assert.Equal([created.Value.Id], matching);
        }

        await using var otherCompany = CreateContext(databaseName, new TestActor("admin-2", "tenant-1", 22));
        var otherDirectory = new PlatformBranchDirectory(otherCompany, new TestActor("admin-2", "tenant-1", 22));
        Assert.Empty(await otherDirectory.ListActiveAsync());

        await using var missingCompany = CreateContext(databaseName, new TestActor("admin-3", "tenant-1", null));
        var missingStore = new BranchStore(missingCompany, new TestActor("admin-3", "tenant-1", null), TimeProvider.System);
        Assert.Empty(await missingStore.GetLookupAsync(CancellationToken.None));
        var denied = await missingStore.CreateAsync(
            new BranchMutationRequest("NOPE", "Missing", "مفقود"),
            CancellationToken.None);
        Assert.True(denied.IsFailure);
        Assert.Equal("Branches.CompanyContextRequired", denied.Error.Code);
    }

    [Fact]
    public void Controller_EnforcesSenderOnlyVersionedRouteAndBranchPermissions()
    {
        var ctor = Assert.Single(typeof(BranchesController).GetConstructors());
        Assert.Equal([typeof(ISender)], ctor.GetParameters().Select(p => p.ParameterType));

        var route = Assert.Single(typeof(BranchesController).GetCustomAttributes<RouteAttribute>(inherit: true));
        Assert.Equal("api/v{version:apiVersion}/branches", route.Template);
        Assert.NotNull(typeof(BranchesController).GetCustomAttribute<TenantMemberAttribute>());

        AssertPermission(nameof(BranchesController.GetPage), PlatformPermissions.ViewBranches);
        AssertPermission(nameof(BranchesController.GetById), PlatformPermissions.ViewBranches);
        AssertPermission(nameof(BranchesController.Create), PlatformPermissions.CreateBranches);
        AssertPermission(nameof(BranchesController.CreateBulk), PlatformPermissions.CreateBranches);
        AssertPermission(nameof(BranchesController.Update), PlatformPermissions.EditBranches);
        AssertPermission(nameof(BranchesController.Close), PlatformPermissions.EditBranches);
        AssertPermission(nameof(BranchesController.Reopen), PlatformPermissions.EditBranches);
        AssertPermission(nameof(BranchesController.Archive), PlatformPermissions.ArchiveBranches);
        AssertPermission(nameof(BranchesController.Restore), PlatformPermissions.RestoreBranches);

        var lookupMethod = typeof(BranchesController).GetMethod(nameof(BranchesController.GetLookup))!;
        Assert.Null(lookupMethod.GetCustomAttribute<HasPermissionAttribute>());
        Assert.Contains(PlatformPermissions.ViewBranches, PlatformPermissions.TenantAdministration);
        Assert.Contains(PlatformPermissions.CreateBranches, PlatformPermissions.TenantAdministration);
        Assert.Contains(PlatformPermissions.EditBranches, PlatformPermissions.TenantAdministration);
        Assert.Contains(PlatformPermissions.ArchiveBranches, PlatformPermissions.TenantAdministration);
        Assert.Contains(PlatformPermissions.RestoreBranches, PlatformPermissions.TenantAdministration);
    }

    private static void AssertPermission(string methodName, string expectedPermission)
    {
        var method = typeof(BranchesController).GetMethod(methodName)!;
        var attribute = method.GetCustomAttribute<HasPermissionAttribute>();
        Assert.NotNull(attribute);
        Assert.Equal(expectedPermission, attribute.Policy);
    }

    private static PlatformDbContext CreateContext(string databaseName, ICurrentActor actor)
    {
        var options = new DbContextOptionsBuilder<PlatformDbContext>()
            .UseInMemoryDatabase(databaseName)
            .Options;
        return new PlatformDbContext(options, actor);
    }

    private sealed class TestActor(string? userId, string? tenantId, int? companyId) : ICurrentActor
    {
        public string? UserId { get; } = userId;
        public string? TenantId { get; } = tenantId;
        public int? CompanyId { get; } = companyId;
    }
}
