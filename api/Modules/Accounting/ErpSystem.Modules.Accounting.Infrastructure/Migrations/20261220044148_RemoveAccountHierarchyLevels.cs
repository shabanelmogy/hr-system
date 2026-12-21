using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Accounting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RemoveAccountHierarchyLevels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Accounts_AccountHierarchyLevels_TenantId_CompanyId_AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts");

            migrationBuilder.DropTable(
                name: "AccountHierarchyLevels",
                schema: "acc");

            migrationBuilder.DropIndex(
                name: "IX_Accounts_TenantId_CompanyId_AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts");

            migrationBuilder.DropColumn(
                name: "AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AccountHierarchyLevels",
                schema: "acc",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CanPost = table.Column<bool>(type: "bit", nullable: false),
                    CompanyId = table.Column<int>(type: "int", nullable: false),
                    CreatedById = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DeletedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedOn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    LevelNumber = table.Column<int>(type: "int", nullable: false),
                    NameAr = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    TenantId = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    UpdatedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedOn = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AccountHierarchyLevels", x => x.Id);
                    table.UniqueConstraint("AK_AccountHierarchyLevels_TenantId_CompanyId_Id", x => new { x.TenantId, x.CompanyId, x.Id });
                });

            migrationBuilder.CreateIndex(
                name: "IX_Accounts_TenantId_CompanyId_AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts",
                columns: new[] { "TenantId", "CompanyId", "AccountHierarchyLevelId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountHierarchyLevels_TenantId",
                schema: "acc",
                table: "AccountHierarchyLevels",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_AccountHierarchyLevels_TenantId_CompanyId",
                schema: "acc",
                table: "AccountHierarchyLevels",
                columns: new[] { "TenantId", "CompanyId" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountHierarchyLevels_TenantId_CompanyId_LevelNumber",
                schema: "acc",
                table: "AccountHierarchyLevels",
                columns: new[] { "TenantId", "CompanyId", "LevelNumber" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Accounts_AccountHierarchyLevels_TenantId_CompanyId_AccountHierarchyLevelId",
                schema: "acc",
                table: "Accounts",
                columns: new[] { "TenantId", "CompanyId", "AccountHierarchyLevelId" },
                principalSchema: "acc",
                principalTable: "AccountHierarchyLevels",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);
        }
    }
}
