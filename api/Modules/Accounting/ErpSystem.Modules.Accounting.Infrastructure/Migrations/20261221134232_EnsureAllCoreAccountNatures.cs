using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Accounting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class EnsureAllCoreAccountNatures : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO [acc].[AccountTypeDefinitions]
                    ([Code], [NameEn], [NameAr], [NatureCode], [IsSystem], [CreatedById], [CreatedOn], [CreatedByPc], [IsDeleted], [TenantId], [CompanyId])
                SELECT v.[Code], v.[NameEn], v.[NameAr], v.[NatureCode], CAST(1 AS bit), N'system', SYSUTCDATETIME(), N'migration', CAST(0 AS bit), c.[TenantId], c.[CompanyId]
                FROM (SELECT DISTINCT [TenantId], [CompanyId] FROM [acc].[Accounts] WHERE [IsDeleted] = 0) AS c
                CROSS APPLY (VALUES
                    (N'ASSET', N'Asset', N'أصل', N'ASSET'),
                    (N'LIABILITY', N'Liability', N'التزام', N'LIABILITY'),
                    (N'EQUITY', N'Equity', N'حقوق الملكية', N'EQUITY'),
                    (N'REVENUE', N'Revenue', N'إيراد', N'REVENUE'),
                    (N'EXPENSE', N'Expense', N'مصروف', N'EXPENSE'),
                    (N'OFF_BALANCE', N'Off Balance', N'خارج الميزانية', N'OFF_BALANCE')
                ) AS v([Code], [NameEn], [NameAr], [NatureCode])
                WHERE NOT EXISTS (
                    SELECT 1 FROM [acc].[AccountTypeDefinitions] AS d
                    WHERE d.[TenantId] = c.[TenantId]
                      AND d.[CompanyId] = c.[CompanyId]
                      AND d.[Code] = v.[Code]);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM [acc].[AccountTypeDefinitions]
                WHERE [IsSystem] = 1 AND [CreatedById] = N'system' AND [CreatedByPc] = N'migration';
                """);
        }
    }
}
