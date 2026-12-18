using System.Runtime.CompilerServices;

namespace ErpSystem.ArchitectureTests;

public sealed class CostCenterOwnershipArchitectureTests
{
    private static readonly string ApiRoot = FindApiRoot();

    [Fact]
    public void CostCenterMaster_IsOwnedOnlyByAccounting()
    {
        var hrRoot = Path.Combine(ApiRoot, "Modules", "HR");
        var accountingRoot = Path.Combine(ApiRoot, "Modules", "Accounting");

        Assert.False(File.Exists(Path.Combine(
            hrRoot,
            "ErpSystem.Modules.HR.Domain",
            "OrganizationalStructure",
            "Entities",
            "CostCenter.cs")));
        Assert.False(File.Exists(Path.Combine(
            hrRoot,
            "ErpSystem.Modules.HR.Infrastructure",
            "Persistence",
            "Configurations",
            "OrganizationalStructure",
            "CostCenterConfiguration.cs")));

        var hrDbContext = File.ReadAllText(Path.Combine(
            hrRoot,
            "ErpSystem.Modules.HR.Infrastructure",
            "Persistence",
            "HrDbContext.cs"));
        var resources = File.ReadAllText(Path.Combine(
            hrRoot,
            "ErpSystem.Modules.HR.Application",
            "Features",
            "OrganizationalStructure",
            "Management",
            "OrganizationalResources.cs"));
        var accountingDbContext = File.ReadAllText(Path.Combine(
            accountingRoot,
            "ErpSystem.Modules.Accounting.Infrastructure",
            "AccountingDbContext.cs"));

        Assert.DoesNotContain("DbSet<CostCenter>", hrDbContext, StringComparison.Ordinal);
        Assert.DoesNotContain("cost-centers", resources, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("DbSet<CostCenter> CostCenters", accountingDbContext, StringComparison.Ordinal);
    }

    [Fact]
    public void HrCostCenterValidation_DependsOnAccountingContractsOnly()
    {
        var hrRoot = Path.Combine(ApiRoot, "Modules", "HR");
        var sourceFiles = Directory.GetFiles(hrRoot, "*.cs", SearchOption.AllDirectories)
            .Where(path =>
                !path.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase) &&
                !path.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase))
            .ToArray();

        var sources = sourceFiles.Select(File.ReadAllText).ToArray();
        Assert.Contains(sources, source =>
            source.Contains("IAccountingCostCenterCatalog", StringComparison.Ordinal));
        Assert.DoesNotContain(sources, source =>
            source.Contains("ErpSystem.Modules.Accounting.Infrastructure", StringComparison.Ordinal) ||
            source.Contains("ErpSystem.Modules.Accounting.Domain", StringComparison.Ordinal));
    }

    private static string FindApiRoot([CallerFilePath] string sourcePath = "")
    {
        foreach (var start in new[] { Path.GetDirectoryName(sourcePath), Directory.GetCurrentDirectory(), AppContext.BaseDirectory }
                     .Where(value => !string.IsNullOrWhiteSpace(value)))
        {
            for (var directory = new DirectoryInfo(start!); directory is not null; directory = directory.Parent)
            {
                if (File.Exists(Path.Combine(directory.FullName, "ErpSystem.sln")) &&
                    Directory.Exists(Path.Combine(directory.FullName, "Modules")))
                    return directory.FullName;
            }
        }

        throw new DirectoryNotFoundException("Could not locate the ERPSYSTEM API root.");
    }
}
