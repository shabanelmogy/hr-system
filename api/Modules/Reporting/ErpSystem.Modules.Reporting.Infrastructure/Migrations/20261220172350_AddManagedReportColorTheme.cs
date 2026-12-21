using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ErpSystem.Modules.Reporting.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddManagedReportColorTheme : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ColorTheme",
                schema: "rpt",
                table: "GlobalCrystalReports",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "original");

            migrationBuilder.AddColumn<string>(
                name: "ColorTheme",
                schema: "rpt",
                table: "CrystalReports",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "original");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ColorTheme",
                schema: "rpt",
                table: "GlobalCrystalReports");

            migrationBuilder.DropColumn(
                name: "ColorTheme",
                schema: "rpt",
                table: "CrystalReports");
        }
    }
}
