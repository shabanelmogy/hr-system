using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Queries;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class CostCenterTests
{
    [Fact]
    public void DomainCostCenter_NormalizesCodeAndRejectsSelfParent()
    {
        var costCenter = new CostCenter(" cc-hq ", "Headquarters", "الإدارة العامة");
        Assert.Equal("CC-HQ", costCenter.CostCenterCode);

        var entityType = costCenter.GetType();
        entityType.GetProperty(nameof(CostCenter.Id))!.SetValue(costCenter, 5);
        Assert.ThrowsAny<Exception>(() => costCenter.ChangeParent(5));
    }

    [Fact]
    public async Task CostCenterStore_HandlesHierarchyDuplicatesCycleArchiveRestoreAndCatalog()
    {
        var options = new DbContextOptionsBuilder<AccountingDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options;
        var actor = new TestActor("tenant-1", 11);
        await using var context = new AccountingDbContext(options, actor, TimeProvider.System);
        var store = new CostCenterStore(context, actor, TimeProvider.System);
        var catalog = new AccountingCostCenterCatalog(context);

        var root = await store.CreateAsync(
            new CostCenterMutationRequest("cc-hq", "Headquarters", "الإدارة العامة"),
            CancellationToken.None);
        Assert.True(root.IsSuccess);
        Assert.Equal("CC-HQ", root.Value.Code);

        var duplicateCode = await store.CreateAsync(
            new CostCenterMutationRequest("CC-HQ", "Duplicate", "مكرر"),
            CancellationToken.None);
        Assert.False(duplicateCode.IsSuccess);
        Assert.Equal("CostCenters.DuplicateCode", duplicateCode.Error.Code);

        var child = await store.CreateAsync(
            new CostCenterMutationRequest("cc-fin", "Finance", "المالية", ParentCostCenterId: root.Value.Id),
            CancellationToken.None);
        Assert.True(child.IsSuccess);
        Assert.Equal(root.Value.Id, child.Value.ParentCostCenterId);

        // Indirect cycle check: setting root's parent to child must fail.
        var cycle = await store.UpdateAsync(
            root.Value.Id,
            new CostCenterMutationRequest("CC-HQ", "Headquarters", "الإدارة العامة", ParentCostCenterId: child.Value.Id),
            CancellationToken.None);
        Assert.False(cycle.IsSuccess);
        Assert.Equal("CostCenters.RecursiveHierarchy", cycle.Error.Code);

        // Archiving parent while child is active must fail.
        var archiveBlocked = await store.ArchiveAsync(root.Value.Id, CancellationToken.None);
        Assert.False(archiveBlocked.IsSuccess);
        Assert.Equal("CostCenters.InUse", archiveBlocked.Error.Code);

        // Archive child -> archive parent -> restore parent -> restore child.
        Assert.True((await store.ArchiveAsync(child.Value.Id, CancellationToken.None)).IsSuccess);
        Assert.True((await store.ArchiveAsync(root.Value.Id, CancellationToken.None)).IsSuccess);

        var restoreChildBeforeParent = await store.RestoreAsync(child.Value.Id, CancellationToken.None);
        Assert.False(restoreChildBeforeParent.IsSuccess);
        Assert.Equal("CostCenters.ParentNotFound", restoreChildBeforeParent.Error.Code);

        Assert.True((await store.RestoreAsync(root.Value.Id, CancellationToken.None)).IsSuccess);
        Assert.True((await store.RestoreAsync(child.Value.Id, CancellationToken.None)).IsSuccess);

        var bulk = await store.CreateBulkAsync(
            [
                new CostCenterMutationRequest("cc-ops", "Operations", "العمليات"),
                new CostCenterMutationRequest("cc-hr", "Human Resources", "الموارد البشرية")
            ],
            CancellationToken.None);
        Assert.True(bulk.IsSuccess);
        Assert.Equal(2, bulk.Value.CreatedCount);

        var lookup = await store.GetLookupAsync(CancellationToken.None);
        Assert.Equal(4, lookup.Count);

        var catalogList = await catalog.GetActiveAsync("tenant-1", 11, CancellationToken.None);
        Assert.Equal(4, catalogList.Count);
        Assert.NotNull(await catalog.FindActiveByCodeAsync("tenant-1", 11, "cc-fin", CancellationToken.None));
        Assert.Null(await catalog.FindActiveByCodeAsync("tenant-1", 12, "cc-fin", CancellationToken.None));

        var page = await store.GetPageAsync(new GetCostCentersQuery
        {
            Search = "HQ",
            SearchOperator = "doesNotContain",
            SearchField = "all",
            PageNumber = 1,
            PageSize = 10
        }, CancellationToken.None);
        Assert.DoesNotContain(page.Items, item => item.Code == "CC-HQ");
        Assert.Equal(3, page.Items.Count);
    }

    [Fact]
    public void CostCenterStore_PageAndGetByIdQueries_TranslateToSqlServer()
    {
        var options = new DbContextOptionsBuilder<AccountingDbContext>()
            .UseSqlServer("Server=(localdb)\\mssqllocaldb;Database=ErpSqlTranslationCheck;Trusted_Connection=True;")
            .Options;
        var actor = new TestActor("tenant-1", 11);
        using var context = new AccountingDbContext(options, actor, TimeProvider.System);
        var store = new CostCenterStore(context, actor, TimeProvider.System);

        var queries = new[]
        {
            new GetCostCentersQuery { PageNumber = 1, PageSize = 500, Status = "active" },
            new GetCostCentersQuery { PageNumber = 1, PageSize = 10, Status = "archived", ParentId = 2, SortBy = "code", SortDirection = "desc" },
            new GetCostCentersQuery { PageNumber = 1, PageSize = 10, Status = "all", Search = "OPS", SearchField = "all", SearchOperator = "contains", SortBy = "parent", SortDirection = "asc" },
            new GetCostCentersQuery { PageNumber = 1, PageSize = 10, Search = "FIN", SearchField = "parent", SearchOperator = "doesNotContain", SortBy = "createdOn", SortDirection = "desc" }
        };

        foreach (var query in queries)
        {
            var sql = store.BuildPageQuery(query).ToQueryString();
            Assert.Contains("CostCenters", sql, StringComparison.OrdinalIgnoreCase);
        }

        var byIdSql = store.BuildByIdQuery(5).ToQueryString();
        Assert.Contains("CostCenters", byIdSql, StringComparison.OrdinalIgnoreCase);
    }

    private sealed class TestActor(string? tenantId, int? companyId) : ICurrentActor
    {
        public string? UserId => "admin";
        public string? TenantId { get; } = tenantId;
        public int? CompanyId { get; } = companyId;
    }
}
