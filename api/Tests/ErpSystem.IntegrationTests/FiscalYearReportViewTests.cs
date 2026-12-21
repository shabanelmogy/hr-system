using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Accounting.Contracts.Reporting;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Entities;
using ErpSystem.Modules.Accounting.Domain.Finance.FiscalYears.Enums;
using ErpSystem.Modules.Accounting.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ErpSystem.IntegrationTests;

public sealed class FiscalYearReportViewTests
{
    [SqlServerFact]
    public async Task FiscalYears_ViewScopesPeriodsAndPreservesTheManagedReportContract()
    {
        await using var database = await SqlServerTestDatabase.CreateAsync("ErpFiscalYearReport");
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string, string?> { ["ConnectionStrings:Accounting"] = database.ConnectionString }).Build();
        var services = new ServiceCollection();
        services.AddScoped<Actor>();
        services.AddScoped<ICurrentActor>(provider => provider.GetRequiredService<Actor>());
        services.AddAccountingInfrastructure(configuration);
        await using var provider = services.BuildServiceProvider();

        AsyncServiceScope CreateScope(string? tenant, int? company)
        {
            var scope = provider.CreateAsyncScope();
            var actor = scope.ServiceProvider.GetRequiredService<Actor>();
            actor.TenantId = tenant;
            actor.CompanyId = company;
            return scope;
        }

        await using var first = CreateScope("tenant-1", 11);
        var db = first.ServiceProvider.GetRequiredService<AccountingDbContext>();
        await db.Database.MigrateAsync();
        var year = CreateYear("FY-2027");
        var archived = CreateYear("FY-ARCHIVED");
        archived.IsDeleted = true;
        db.FiscalYears.AddRange(year, archived);
        await db.SaveChangesAsync();

        foreach (var (tenant, company) in new[] { ("tenant-1", 22), ("tenant-2", 11) })
        {
            await using var other = CreateScope(tenant, company);
            var otherDb = other.ServiceProvider.GetRequiredService<AccountingDbContext>();
            otherDb.FiscalYears.Add(CreateYear("FY-2027"));
            await otherDb.SaveChangesAsync();
        }

        var source = first.ServiceProvider.GetRequiredService<IAccountingReportingSource>();
        var rows = await source.GetFiscalYearsAsync("FY-2027", "السنة المالية 2027", "Fiscal Year 2027", 10001, default);
        Assert.Equal(Enumerable.Range(1, 12), rows.Select(row => row.FiscalPeriodSequence!.Value));
        Assert.All(rows, row =>
        {
            Assert.Equal(year.Id, row.FiscalYearId);
            Assert.Equal("FY-2027", row.FiscalYearCode);
            Assert.Equal("Fiscal Year 2027", row.FiscalYearEn);
            Assert.Equal("Monthly", row.PeriodFrequency);
            Assert.Equal("Draft", row.FiscalYearStatus);
            Assert.NotNull(row.FiscalPeriodId);
            Assert.NotNull(row.FiscalPeriodCode);
            Assert.Equal("Draft", row.FiscalPeriodStatus);
        });
        Assert.Empty(await source.GetFiscalYearsAsync("FY-ARCHIVED", null, null, 10001, default));
        Assert.Empty(await source.GetFiscalYearsAsync(null, "غير موجود", null, 10001, default));
        Assert.Empty(await source.GetFiscalYearsAsync(null, null, "Other", 10001, default));
        Assert.Equal(3, (await source.GetFiscalYearsAsync(null, null, null, 3, default)).Count);

        year.UpdateDraft(year.Code, year.NameAr, year.NameEn, year.StartDate, year.EndDate, FiscalPeriodFrequency.Quarterly);
        await db.SaveChangesAsync();
        var quarters = await source.GetFiscalYearsAsync(null, null, null, 10001, default);
        Assert.Equal(4, quarters.Count);
        Assert.All(quarters, row => Assert.Equal("Quarterly", row.PeriodFrequency));
        await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE acc.FiscalPeriods SET IsDeleted = 1 WHERE FiscalYearId = {year.Id}");
        var emptyYear = Assert.Single(await source.GetFiscalYearsAsync(null, null, null, 10001, default));
        Assert.Null(emptyYear.FiscalPeriodId);
        Assert.Null(emptyYear.FiscalPeriodStatus);

        await using var missingCompany = CreateScope("tenant-1", null);
        await using var missingTenant = CreateScope(null, 11);
        foreach (var scope in new[] { missingCompany, missingTenant })
        {
            var unscoped = scope.ServiceProvider.GetRequiredService<IAccountingReportingSource>();
            Assert.Empty(await unscoped.GetFiscalYearsAsync(null, null, null, 10001, default));
        }
    }

    private static FiscalYear CreateYear(string code) =>
        new(code, "السنة المالية 2027", "Fiscal Year 2027", new DateOnly(2027, 1, 1),
            new DateOnly(2027, 12, 31), FiscalPeriodFrequency.Monthly);

    private sealed class Actor : ICurrentActor
    {
        public string? UserId => "report-test";
        public string? TenantId { get; set; }
        public int? CompanyId { get; set; }
    }
}