using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Accounting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SeedDynamicAccountTypeDefaultsV2 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_AccountTypeDefinitions_TenantId_CompanyId_IsSystem",
                schema: "acc",
                table: "AccountTypeDefinitions",
                columns: new[] { "TenantId", "CompanyId", "IsSystem" });

            migrationBuilder.Sql("""
                INSERT INTO [acc].[AccountTypeDefinitions]
                    ([Code], [NameEn], [NameAr], [NatureCode], [IsSystem], [CreatedById], [CreatedOn], [CreatedByPc], [IsDeleted], [TenantId], [CompanyId])
                SELECT DISTINCT v.[Code], v.[NameEn], v.[NameAr], v.[NatureCode], CAST(1 AS bit), N'system', SYSUTCDATETIME(), N'migration', CAST(0 AS bit), a.[TenantId], a.[CompanyId]
                FROM [acc].[Accounts] AS a
                CROSS APPLY (VALUES
                    (1, N'ASSET', N'Asset', N'أصل', N'ASSET'),
                    (2, N'LIABILITY', N'Liability', N'التزام', N'LIABILITY'),
                    (3, N'EQUITY', N'Equity', N'حقوق الملكية', N'EQUITY'),
                    (4, N'REVENUE', N'Revenue', N'إيراد', N'REVENUE'),
                    (5, N'EXPENSE', N'Expense', N'مصروف', N'EXPENSE'),
                    (6, N'OFF_BALANCE', N'Off Balance', N'خارج الميزانية', N'OFF_BALANCE')
                ) AS v([LegacyType], [Code], [NameEn], [NameAr], [NatureCode])
                WHERE a.[AccountType] = v.[LegacyType]
                  AND a.[IsDeleted] = 0
                  AND NOT EXISTS (
                        SELECT 1 FROM [acc].[AccountTypeDefinitions] AS d
                        WHERE d.[TenantId] = a.[TenantId]
                          AND d.[CompanyId] = a.[CompanyId]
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

            migrationBuilder.DropIndex(
                name: "IX_AccountTypeDefinitions_TenantId_CompanyId_IsSystem",
                schema: "acc",
                table: "AccountTypeDefinitions");
        }
    }
}
