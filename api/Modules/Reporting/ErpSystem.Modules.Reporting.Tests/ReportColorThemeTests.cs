using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Commands;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Queries;
using ErpSystem.Modules.Reporting.Domain.Analytics.CrystalReports.Entities;

namespace ErpSystem.Modules.Reporting.Tests;

public sealed class ReportColorThemeTests
{
    [Theory]
    [InlineData("application", "blue", "green", "blue")]
    [InlineData("application", null, null, "original")]
    [InlineData("company", "navy", "orange", "orange")]
    [InlineData("company", "navy", null, "navy")]
    [InlineData("original", "blue", "orange", "original")]
    [InlineData("black-white", "blue", null, "black-white")]
    [InlineData("monochrome", "navy", "orange", "monochrome")]
    [InlineData("unknown", "navy", "orange", "original")]
    public void ResolvesOnlyApprovedColors(string policy, string? selected, string? company, string expected) =>
        Assert.Equal(expected, ReportColorTheme.Resolve(policy, selected, company));

    [Fact]
    public void BothManagersUseTheSamePolicyAndRejectInvalidValues()
    {
        var global = GlobalCrystalReport.Create("countries", "countries", null);
        var tenant = CrystalReport.Create("fiscalyears", "fiscalyears", "Years", null);
        Assert.Equal("application", global.ColorTheme);
        Assert.Equal("application", tenant.ColorTheme);
        tenant.SetColorTheme("original");
        global.SetColorTheme("blue");
        Assert.Equal("original", tenant.ColorTheme);
        Assert.Equal("blue", global.ColorTheme);
        Assert.Throws<ArgumentOutOfRangeException>(() => tenant.SetColorTheme("#FF0000"));
        global.Archive();
        Assert.Throws<InvalidOperationException>(() => global.SetColorTheme("green"));
    }

    [Fact]
    public void RenderAndManagerValidateDifferentInputs()
    {
        var id = Guid.NewGuid();
        var validator = new RenderCrystalReportQueryValidator();
        Assert.True(validator.Validate(new RenderCrystalReportQuery(id, "en", null)).IsValid);
        Assert.False(validator.Validate(new RenderCrystalReportQuery(id, "en", null, "company")).IsValid);
        var save = new SetGlobalReportColorThemeValidator();
        Assert.False(save.Validate(new SetGlobalReportColorThemeCommand(id, "invalid", "navy")).IsValid);
        Assert.True(save.Validate(new SetGlobalReportColorThemeCommand(id, "AAAAAAAAAAE=", "company")).IsValid);
    }
}
