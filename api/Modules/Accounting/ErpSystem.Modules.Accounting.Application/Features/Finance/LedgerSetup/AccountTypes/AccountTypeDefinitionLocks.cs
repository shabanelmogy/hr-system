namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes;

internal static class AccountTypeDefinitionLocks
{
    public static string CompanyCatalog(string tenantId, int companyId) =>
        $"Accounting:AccountTypes:{tenantId}:{companyId}";
}
