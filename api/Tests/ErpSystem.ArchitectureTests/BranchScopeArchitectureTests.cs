using System.Reflection;
using System.Runtime.CompilerServices;

namespace ErpSystem.ArchitectureTests;

public sealed class BranchScopeArchitectureTests
{
    private static readonly string ApiRoot = FindApiRoot();

    [Fact]
    public void EveryDomainEntityWithBranchId_DeclaresBranchScopeMarker()
    {
        var modulesRoot = Path.Combine(ApiRoot, "Modules");
        var domainDlls = Directory.GetFiles(
            modulesRoot,
            "ErpSystem.Modules.*.Domain.dll",
            SearchOption.AllDirectories)
            .Where(path => path.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase))
            .GroupBy(Path.GetFileName, StringComparer.OrdinalIgnoreCase)
            .Select(group => group.OrderByDescending(File.GetLastWriteTimeUtc).First())
            .ToArray();

        Assert.NotEmpty(domainDlls);

        var violations = new List<string>();
        foreach (var dll in domainDlls)
        {
            var assembly = Assembly.LoadFrom(dll);
            foreach (var type in assembly.GetTypes().Where(t => t.IsClass && !t.IsAbstract))
            {
                var prop = type.GetProperty("BranchId", BindingFlags.Instance | BindingFlags.Public);
                if (prop is null ||
                    type.FullName == "ErpSystem.Modules.Platform.Domain.Security.Users.Entities.UserBranchAccessBranch")
                    continue;

                var interfaces = type.GetInterfaces().Select(i => i.FullName).ToHashSet(StringComparer.Ordinal);
                if (prop.PropertyType == typeof(int) &&
                    !interfaces.Contains("ErpSystem.BuildingBlocks.Domain.Abstractions.IBranchScoped"))
                {
                    violations.Add($"{type.FullName} has int BranchId without IBranchScoped.");
                }
                else if (prop.PropertyType == typeof(int?) &&
                         !interfaces.Contains("ErpSystem.BuildingBlocks.Domain.Abstractions.IOptionalBranchScoped"))
                {
                    violations.Add($"{type.FullName} has int? BranchId without IOptionalBranchScoped.");
                }
            }
        }

        Assert.True(
            violations.Count == 0,
            "Unscoped BranchId entities detected:\n" + string.Join('\n', violations));
    }

    [Fact]
    public void PlatformBranchAccessPermissionsAndBranchAdminRole_AreRegistered()
    {
        var contractsPath = Path.Combine(
            ApiRoot,
            "Modules",
            "Platform",
            "ErpSystem.Modules.Platform.Contracts",
            "Authorization",
            "PermissionContracts.cs");
        var source = File.ReadAllText(contractsPath);

        Assert.Contains("public const string BranchAdmin = \"Branch Admin\";", source, StringComparison.Ordinal);
        Assert.Contains("public const string ViewUserBranchAccess = \"UserBranchAccess:View\";", source, StringComparison.Ordinal);
        Assert.Contains("public const string EditUserBranchAccess = \"UserBranchAccess:Edit\";", source, StringComparison.Ordinal);
        Assert.Contains("ViewUserBranchAccess, EditUserBranchAccess,", source, StringComparison.Ordinal);
        Assert.Contains("BranchAdminExcludedPermissions", source, StringComparison.Ordinal);
    }

    private static string FindApiRoot([CallerFilePath] string sourceFile = "")
    {
        var directory = new DirectoryInfo(Path.GetDirectoryName(sourceFile)!);
        while (directory is not null)
        {
            if (File.Exists(Path.Combine(directory.FullName, "ErpSystem.sln")))
                return directory.FullName;
            directory = directory.Parent;
        }

        throw new InvalidOperationException("Unable to locate ErpSystem.sln.");
    }
}
