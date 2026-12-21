using ErpSystem.BuildingBlocks.Domain.Abstractions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Reporting;

internal sealed class FiscalYearReportViewRow : ICompanyScoped
{
    public required string TenantId { get; set; }
    public int CompanyId { get; set; }
    public int FiscalYearId { get; init; }
    public required string FiscalYearCode { get; init; }
    public required string FiscalYearAr { get; init; }
    public required string FiscalYearEn { get; init; }
    public DateOnly FiscalYearStartDate { get; init; }
    public DateOnly FiscalYearEndDate { get; init; }
    public int PeriodFrequency { get; init; }
    public int FiscalYearStatus { get; init; }
    public int? FiscalPeriodId { get; init; }
    public int? FiscalPeriodSequence { get; init; }
    public string? FiscalPeriodCode { get; init; }
    public string? FiscalPeriodAr { get; init; }
    public string? FiscalPeriodEn { get; init; }
    public DateOnly? FiscalPeriodStartDate { get; init; }
    public DateOnly? FiscalPeriodEndDate { get; init; }
    public int? FiscalPeriodStatus { get; init; }
}

internal sealed class FiscalYearReportViewConfiguration : IEntityTypeConfiguration<FiscalYearReportViewRow>
{
    public void Configure(EntityTypeBuilder<FiscalYearReportViewRow> builder)
    {
        builder.HasNoKey();
        builder.ToView("vw_FiscalYears", AccountingDbContext.Schema);
    }
}
