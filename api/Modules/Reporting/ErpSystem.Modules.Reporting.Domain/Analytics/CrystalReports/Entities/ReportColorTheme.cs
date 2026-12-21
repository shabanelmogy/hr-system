namespace ErpSystem.Modules.Reporting.Domain.Analytics.CrystalReports.Entities;

public static class ReportColorTheme
{
    public const string Application = "application";
    public const string Original = "original";
    public const string Company = "company";
    public const string BlackWhite = "black-white";

    public static bool IsPalette(string? value) =>
        value is "green" or "blue" or "orange" or "navy" or "monochrome";

    public static bool IsValid(string? value) =>
        value is Application or Original or Company or BlackWhite || IsPalette(value);

    public static string Resolve(string policy, string? application, string? company)
    {
        if (policy == Company && IsPalette(company)) return company!;
        if (policy is Application or Company) return IsPalette(application) ? application! : Original;
        return IsValid(policy) ? policy : Original;
    }
}
