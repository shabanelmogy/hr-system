using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Accounting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddFiscalYearsReportView : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE VIEW [acc].[vw_FiscalYears] WITH SCHEMABINDING AS
                SELECT y.TenantId, y.CompanyId,
                       y.Id AS FiscalYearId, y.Code AS FiscalYearCode,
                       y.NameAr AS FiscalYearAr, y.NameEn AS FiscalYearEn,
                       y.StartDate AS FiscalYearStartDate, y.EndDate AS FiscalYearEndDate,
                       y.PeriodFrequency, y.Status AS FiscalYearStatus,
                       p.Id AS FiscalPeriodId, p.[Sequence] AS FiscalPeriodSequence,
                       p.Code AS FiscalPeriodCode, p.NameAr AS FiscalPeriodAr, p.NameEn AS FiscalPeriodEn,
                       p.StartDate AS FiscalPeriodStartDate, p.EndDate AS FiscalPeriodEndDate,
                       p.Status AS FiscalPeriodStatus
                FROM [acc].[FiscalYears] AS y
                LEFT JOIN [acc].[FiscalPeriods] AS p
                    ON p.TenantId = y.TenantId AND p.CompanyId = y.CompanyId
                    AND p.FiscalYearId = y.Id AND p.IsDeleted = 0
                WHERE y.IsDeleted = 0;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DROP VIEW [acc].[vw_FiscalYears];");
        }
    }
}
