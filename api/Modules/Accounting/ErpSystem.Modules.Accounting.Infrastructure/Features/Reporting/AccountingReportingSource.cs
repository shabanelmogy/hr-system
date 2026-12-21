using ErpSystem.Modules.Accounting.Contracts.Reporting;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Reporting;

internal sealed class AccountingReportingSource(AccountingDbContext context) : IAccountingReportingSource
{
    public async Task<IReadOnlyList<AccountingFiscalYearReportRow>> GetFiscalYearsAsync(
        string? code,
        string? nameAr,
        string? nameEn,
        int maximumRows,
        CancellationToken cancellationToken)
    {
        var limit = ValidateMaximumRows(maximumRows);
        var rows = await context.Set<FiscalYearReportViewRow>()
            .Where(row => (code == null || row.FiscalYearCode == code)
                          && (nameAr == null || row.FiscalYearAr == nameAr)
                          && (nameEn == null || row.FiscalYearEn == nameEn))
            .OrderBy(row => row.FiscalYearStartDate)
            .ThenBy(row => row.FiscalYearId)
            .ThenBy(row => row.FiscalPeriodSequence)
            .Take(limit)
            .ToListAsync(cancellationToken);

        return rows.Select(row => new AccountingFiscalYearReportRow(
            row.FiscalYearId,
            row.FiscalYearCode,
            row.FiscalYearAr,
            row.FiscalYearEn,
            row.FiscalYearStartDate,
            row.FiscalYearEndDate,
            PeriodFrequencyName(row.PeriodFrequency),
            FiscalYearStatusName(row.FiscalYearStatus),
            row.FiscalPeriodId,
            row.FiscalPeriodSequence,
            row.FiscalPeriodCode,
            row.FiscalPeriodAr,
            row.FiscalPeriodEn,
            row.FiscalPeriodStartDate,
            row.FiscalPeriodEndDate,
            row.FiscalPeriodStatus is int status ? FiscalPeriodStatusName(status) : null))
            .ToArray();
    }

    private static int ValidateMaximumRows(int maximumRows) =>
        maximumRows is > 0 and <= 100_001
            ? maximumRows
            : throw new ArgumentOutOfRangeException(nameof(maximumRows));

    private static string PeriodFrequencyName(int value) => value switch
    {
        1 => "Monthly",
        2 => "Quarterly",
        _ => "Unknown"
    };

    private static string FiscalYearStatusName(int value) => value switch
    {
        1 => "Draft",
        2 => "Open",
        3 => "Closing",
        4 => "Closed",
        5 => "Locked",
        _ => "Unknown"
    };

    private static string FiscalPeriodStatusName(int value) => value switch
    {
        1 => "Draft",
        2 => "Open",
        3 => "Closed",
        4 => "Locked",
        _ => "Unknown"
    };
}
