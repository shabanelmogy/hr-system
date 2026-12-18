using ErpSystem.Modules.Accounting.Contracts;

namespace ErpSystem.Modules.HR.Tests;

internal sealed class TestAccountingCostCenterCatalog : IAccountingCostCenterCatalog
{
    private readonly Dictionary<string, AccountingCostCenterCatalogItem> _items;

    public TestAccountingCostCenterCatalog(params string[] activeCodes)
    {
        _items = activeCodes
            .Select((code, index) => new AccountingCostCenterCatalogItem(
                index + 1,
                code.Trim().ToUpperInvariant(),
                code.Trim().ToUpperInvariant(),
                code.Trim().ToUpperInvariant(),
                null))
            .ToDictionary(item => item.CostCenterCode, StringComparer.OrdinalIgnoreCase);
    }

    public string? LastTenantId { get; private set; }
    public int? LastCompanyId { get; private set; }

    public Task<IReadOnlyList<AccountingCostCenterCatalogItem>> GetActiveAsync(
        string tenantId,
        int companyId,
        CancellationToken cancellationToken)
    {
        LastTenantId = tenantId;
        LastCompanyId = companyId;
        return Task.FromResult<IReadOnlyList<AccountingCostCenterCatalogItem>>(_items.Values.ToArray());
    }

    public Task<AccountingCostCenterCatalogItem?> FindActiveByCodeAsync(
        string tenantId,
        int companyId,
        string costCenterCode,
        CancellationToken cancellationToken)
    {
        LastTenantId = tenantId;
        LastCompanyId = companyId;
        _items.TryGetValue(costCenterCode.Trim(), out var item);
        return Task.FromResult(item);
    }
}
