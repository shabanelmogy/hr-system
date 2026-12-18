using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.HR.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class MoveBranchesToPlatform : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AttendanceDevices_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "AttendanceDevices");

            migrationBuilder.DropForeignKey(
                name: "FK_Departments_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "Departments");

            migrationBuilder.DropForeignKey(
                name: "FK_JobOffers_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobOffers");

            migrationBuilder.DropForeignKey(
                name: "FK_JobOpenings_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobOpenings");

            migrationBuilder.DropForeignKey(
                name: "FK_JobRequisitions_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobRequisitions");

            migrationBuilder.DropForeignKey(
                name: "FK_PositionEnvelopes_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "PositionEnvelopes");

            migrationBuilder.DropForeignKey(
                name: "FK_WorkforceBudgetLines_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "WorkforceBudgetLines");

            migrationBuilder.DropForeignKey(
                name: "FK_WorkforcePlanLines_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "WorkforcePlanLines");

            migrationBuilder.DropTable(
                name: "Branches",
                schema: "hr");

            migrationBuilder.CreateTable(
                name: "BranchManagerAssignments",
                schema: "hr",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BranchId = table.Column<int>(type: "int", nullable: false),
                    ManagerEmployeeId = table.Column<int>(type: "int", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    CreatedById = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedOn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    UpdatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedOn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeletedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    TenantId = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    CompanyId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BranchManagerAssignments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BranchManagerAssignments_Employees_TenantId_CompanyId_ManagerEmployeeId",
                        columns: x => new { x.TenantId, x.CompanyId, x.ManagerEmployeeId },
                        principalSchema: "hr",
                        principalTable: "Employees",
                        principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BranchManagerAssignments_TenantId",
                schema: "hr",
                table: "BranchManagerAssignments",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_BranchManagerAssignments_TenantId_CompanyId",
                schema: "hr",
                table: "BranchManagerAssignments",
                columns: new[] { "TenantId", "CompanyId" });

            migrationBuilder.CreateIndex(
                name: "IX_BranchManagerAssignments_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "BranchManagerAssignments",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BranchManagerAssignments_TenantId_CompanyId_ManagerEmployeeId",
                schema: "hr",
                table: "BranchManagerAssignments",
                columns: new[] { "TenantId", "CompanyId", "ManagerEmployeeId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BranchManagerAssignments",
                schema: "hr");

            migrationBuilder.CreateTable(
                name: "Branches",
                schema: "hr",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BranchCode = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ClosedOn = table.Column<DateOnly>(type: "date", nullable: true),
                    CompanyId = table.Column<int>(type: "int", nullable: false),
                    CreatedById = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DeletedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DeletedOn = table.Column<DateTime>(type: "datetime2", nullable: true),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    IsHeadquarters = table.Column<bool>(type: "bit", nullable: false),
                    ManagerId = table.Column<int>(type: "int", nullable: true),
                    NameAr = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    OpenedOn = table.Column<DateOnly>(type: "date", nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    TenantId = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    TimeZoneId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    UpdatedById = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedByPc = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedOn = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Branches", x => x.Id);
                    table.UniqueConstraint("AK_Branches_TenantId_CompanyId_Id", x => new { x.TenantId, x.CompanyId, x.Id });
                });

            migrationBuilder.CreateIndex(
                name: "IX_Branches_TenantId",
                schema: "hr",
                table: "Branches",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_Branches_TenantId_CompanyId",
                schema: "hr",
                table: "Branches",
                columns: new[] { "TenantId", "CompanyId" });

            migrationBuilder.CreateIndex(
                name: "IX_Branches_TenantId_CompanyId_BranchCode",
                schema: "hr",
                table: "Branches",
                columns: new[] { "TenantId", "CompanyId", "BranchCode" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Branches_TenantId_CompanyId_NameAr",
                schema: "hr",
                table: "Branches",
                columns: new[] { "TenantId", "CompanyId", "NameAr" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Branches_TenantId_CompanyId_NameEn",
                schema: "hr",
                table: "Branches",
                columns: new[] { "TenantId", "CompanyId", "NameEn" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_AttendanceDevices_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "AttendanceDevices",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Departments_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "Departments",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_JobOffers_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobOffers",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_JobOpenings_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobOpenings",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_JobRequisitions_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "JobRequisitions",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_PositionEnvelopes_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "PositionEnvelopes",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_WorkforceBudgetLines_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "WorkforceBudgetLines",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_WorkforcePlanLines_Branches_TenantId_CompanyId_BranchId",
                schema: "hr",
                table: "WorkforcePlanLines",
                columns: new[] { "TenantId", "CompanyId", "BranchId" },
                principalSchema: "hr",
                principalTable: "Branches",
                principalColumns: new[] { "TenantId", "CompanyId", "Id" },
                onDelete: ReferentialAction.Restrict);
        }
    }
}
