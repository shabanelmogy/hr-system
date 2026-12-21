using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Accounting.Infrastructure;
using ErpSystem.Modules.Accounting.Infrastructure.Features.Reporting;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Accounting.Tests;

public sealed class AccountingReportingSourceTests
{
    [Fact]
    public void FiscalYears_UseAKeylessAccountingViewWithBothScopeFilters()
    {
        using var context = CreateContext();
        var rows = context.Set<FiscalYearReportViewRow>();
        var entity = rows.EntityType;

        Assert.Null(entity.FindPrimaryKey());
        Assert.Null(entity.GetTableName());
        Assert.Equal("acc", entity.GetViewSchema());
        Assert.Equal("vw_FiscalYears", entity.GetViewName());
        var sql = rows.ToQueryString();
        var where = sql[sql.IndexOf("WHERE", StringComparison.Ordinal)..];
        Assert.Contains("[TenantId] =", where, StringComparison.Ordinal);
        Assert.Contains("[CompanyId] =", where, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(100002)]
    public async Task FiscalYears_RejectInvalidRowLimitsBeforeDatabaseAccess(int limit)
    {
        await using var context = CreateContext();
        var source = new AccountingReportingSource(context);
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() =>
            source.GetFiscalYearsAsync(null, null, null, limit, CancellationToken.None));
    }

    private static AccountingDbContext CreateContext() =>
        new(new DbContextOptionsBuilder<AccountingDbContext>()
            .UseSqlServer("Server=(local);Database=FiscalReportSqlShape;Integrated Security=True")
            .Options, new TestActor("tenant-1", 11));

    private sealed record TestActor(string? TenantId, int? CompanyId) : ICurrentActor
    {
        public string? UserId => "report-test";
    }
}