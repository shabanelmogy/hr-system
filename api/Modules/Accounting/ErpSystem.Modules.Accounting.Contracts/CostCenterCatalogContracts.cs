namespace ErpSystem.Modules.Accounting.Contracts;

/// <summary>
/// Stable read-only company cost-center projection published by Accounting for
/// selectors and validation in other bounded contexts.
/// </summary>
public sealed record AccountingCostCenterCatalogItem(
    int Id,
    string CostCenterCode,
    string NameEn,
    string NameAr,
    int? ParentCostCenterId);

public interface IAccountingCostCenterCatalog
{
    Task<IReadOnlyList<AccountingCostCenterCatalogItem>> GetActiveAsync(
        string tenantId,
        int companyId,
        CancellationToken cancellationToken);

    Task<AccountingCostCenterCatalogItem?> FindActiveByCodeAsync(
        string tenantId,
        int companyId,
        string costCenterCode,
        CancellationToken cancellationToken);
}
