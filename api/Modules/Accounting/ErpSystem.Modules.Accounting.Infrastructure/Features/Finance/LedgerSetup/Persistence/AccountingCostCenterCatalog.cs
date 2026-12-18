using ErpSystem.Modules.Accounting.Contracts;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;

public sealed class AccountingCostCenterCatalog(AccountingDbContext context) : IAccountingCostCenterCatalog
{
    public async Task<IReadOnlyList<AccountingCostCenterCatalogItem>> GetActiveAsync(
        string tenantId,
        int companyId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(tenantId) || companyId <= 0)
            return [];

        return await context.CostCenters
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(item =>
                item.TenantId == tenantId &&
                item.CompanyId == companyId &&
                !item.IsDeleted)
            .OrderBy(item => item.NameEn)
            .ThenBy(item => item.Id)
            .Select(item => new AccountingCostCenterCatalogItem(
                item.Id,
                item.CostCenterCode,
                item.NameEn,
                item.NameAr,
                item.ParentCostCenterId))
            .ToListAsync(cancellationToken);
    }

    public async Task<AccountingCostCenterCatalogItem?> FindActiveByCodeAsync(
        string tenantId,
        int companyId,
        string costCenterCode,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(tenantId) || companyId <= 0 || string.IsNullOrWhiteSpace(costCenterCode))
            return null;

        var normalizedCode = costCenterCode.Trim().ToUpperInvariant();
        return await context.CostCenters
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(item =>
                item.TenantId == tenantId &&
                item.CompanyId == companyId &&
                item.CostCenterCode == normalizedCode &&
                !item.IsDeleted)
            .Select(item => new AccountingCostCenterCatalogItem(
                item.Id,
                item.CostCenterCode,
                item.NameEn,
                item.NameAr,
                item.ParentCostCenterId))
            .FirstOrDefaultAsync(cancellationToken);
    }
}
