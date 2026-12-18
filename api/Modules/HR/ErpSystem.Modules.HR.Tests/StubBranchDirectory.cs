using ErpSystem.Modules.Platform.Contracts.Branches;

namespace ErpSystem.Modules.HR.Tests;

internal sealed class StubBranchDirectory : IBranchDirectory
{
    private readonly Dictionary<int, BranchDirectoryItem> _items;

    public StubBranchDirectory(params BranchDirectoryItem[] items)
    {
        var source = items.Length > 0
            ? items
            :
            [
                DefaultItem(1, "HQ", "Cairo", "القاهرة", isHeadquarters: true),
                DefaultItem(2, "BR2", "Giza", "الجيزة"),
                DefaultItem(3, "BR3", "Port Said", "بورسعيد"),
                DefaultItem(4, "BR4", "Alexandria", "الإسكندرية")
            ];
        _items = source.ToDictionary(item => item.Id);
    }

    public Task<bool> IsActiveAsync(int branchId, CancellationToken cancellationToken = default) =>
        Task.FromResult(_items.TryGetValue(branchId, out var item) && item.IsActive && !item.IsDeleted);

    public Task<IReadOnlyList<BranchDirectoryItem>> ListActiveAsync(
        CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyList<BranchDirectoryItem>>(
            _items.Values.Where(item => item.IsActive && !item.IsDeleted).ToArray());

    public Task<IReadOnlyDictionary<int, BranchDirectoryItem>> GetByIdsAsync(
        IReadOnlyCollection<int> branchIds,
        CancellationToken cancellationToken = default) =>
        Task.FromResult<IReadOnlyDictionary<int, BranchDirectoryItem>>(
            branchIds
                .Distinct()
                .Where(id => _items.ContainsKey(id))
                .ToDictionary(id => id, id => _items[id]));

    public Task<IReadOnlyList<int>> SearchIdsAsync(
        string searchTerm,
        string searchOperator,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
            return Task.FromResult<IReadOnlyList<int>>([]);

        var term = searchTerm.Trim();
        var ids = _items.Values
            .Where(item =>
                item.NameEn.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.NameAr.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.BranchCode.Contains(term, StringComparison.OrdinalIgnoreCase))
            .Select(item => item.Id)
            .ToArray();
        return Task.FromResult<IReadOnlyList<int>>(ids);
    }

    private static BranchDirectoryItem DefaultItem(
        int id,
        string code,
        string nameEn,
        string nameAr,
        bool isHeadquarters = false) =>
        new(
            id,
            code,
            nameEn,
            nameAr,
            "Africa/Cairo",
            new DateOnly(2026, 1, 1),
            null,
            isHeadquarters,
            IsActive: true,
            IsDeleted: false);
}
