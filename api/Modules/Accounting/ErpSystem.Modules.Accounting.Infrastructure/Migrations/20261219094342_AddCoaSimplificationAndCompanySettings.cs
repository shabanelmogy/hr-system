using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Accounting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCoaSimplificationAndCompanySettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "AccountType",
                schema: "acc",
                table: "Accounts",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<int>(
                name: "FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "StrictImmutableMode",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "FxGainAccountId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "FxLossAccountId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "RetainedEarningsAccountId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "RoundingAccountId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "UnrealizedFxGainAccountId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "UnrealizedFxLossAccountId" });

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "FxGainAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "FxLossAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "RetainedEarningsAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "RoundingAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "UnrealizedFxGainAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings",
                columns: new[] { "TenantId", "CompanyId", "UnrealizedFxLossAccountId" },
                principalSchema: "acc",
                principalTable: "Accounts",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropForeignKey(
                name: "FK_AccountingCompanySettings_Accounts_TenantId_CompanyId_UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropIndex(
                name: "IX_AccountingCompanySettings_TenantId_CompanyId_UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "AccountType",
                schema: "acc",
                table: "Accounts");

            migrationBuilder.DropColumn(
                name: "FxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "FxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "RetainedEarningsAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "RoundingAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "StrictImmutableMode",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "UnrealizedFxGainAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.DropColumn(
                name: "UnrealizedFxLossAccountId",
                schema: "acc",
                table: "AccountingCompanySettings");

            migrationBuilder.AlterColumn<int>(
                name: "AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
