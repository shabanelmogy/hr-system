using ErpSystem.Modules.Platform.Contracts.Branches;

namespace ErpSystem.Modules.HR.Infrastructure.Features;

internal static class BranchDirectoryEnricher
{
    public static async Task<IReadOnlyDictionary<int, BranchDirectoryItem>> LoadMapAsync(
        IBranchDirectory branchDirectory,
        IEnumerable<int?> branchIds,
        CancellationToken cancellationToken)
    {
        var ids = branchIds
            .Where(id => id.HasValue && id.Value > 0)
            .Select(id => id!.Value)
            .Distinct()
            .ToArray();

        return ids.Length == 0
            ? new Dictionary<int, BranchDirectoryItem>()
            : await branchDirectory.GetByIdsAsync(ids, cancellationToken);
    }

    public static Task<IReadOnlyDictionary<int, BranchDirectoryItem>> LoadMapAsync(
        IBranchDirectory branchDirectory,
        IEnumerable<int> branchIds,
        CancellationToken cancellationToken) =>
        LoadMapAsync(branchDirectory, branchIds.Select(id => (int?)id), cancellationToken);
}
