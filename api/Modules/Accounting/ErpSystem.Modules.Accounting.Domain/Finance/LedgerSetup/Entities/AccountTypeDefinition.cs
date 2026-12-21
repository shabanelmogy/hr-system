using static ErpSystem.BuildingBlocks.Domain.Guards.DomainGuard;

namespace ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

public static class AccountNatureCodes
{
    public const string Asset = "ASSET";
    public const string Liability = "LIABILITY";
    public const string Equity = "EQUITY";
    public const string Revenue = "REVENUE";
    public const string Expense = "EXPENSE";
    public const string OffBalance = "OFF_BALANCE";

    public static IReadOnlySet<string> All { get; } = new HashSet<string>(StringComparer.Ordinal)
    {
        Asset, Liability, Equity, Revenue, Expense, OffBalance
    };
}

public sealed class AccountTypeDefinition : CompanyAuditableEntity
{
    private AccountTypeDefinition()
    {
    }

    public AccountTypeDefinition(
        string code,
        string nameEn,
        string nameAr,
        string natureCode,
        bool isSystem = false)
    {
        Update(code, nameEn, nameAr, natureCode, isSystem);
    }

    public int Id { get; private set; }
    public string Code { get; private set; } = string.Empty;
    public string NameEn { get; private set; } = string.Empty;
    public string NameAr { get; private set; } = string.Empty;
    public string NatureCode { get; private set; } = string.Empty;
    public bool IsSystem { get; private set; }

    public void Update(string code, string nameEn, string nameAr, string natureCode, bool isSystem)
    {
        if (IsSystem && !string.Equals(NatureCode, natureCode, StringComparison.Ordinal))
            throw new DomainRuleException("Finance.AccountType.SystemNatureImmutable", "A system account type cannot change its nature.");

        var normalizedCode = Required(code, nameof(code)).Trim().ToUpperInvariant();
        if (normalizedCode.Length == 0)
            throw new DomainRuleException("Finance.AccountType.CodeRequired", "An account type code is required.");
        Code = normalizedCode;
        NameEn = Required(nameEn, nameof(nameEn));
        NameAr = Required(nameAr, nameof(nameAr));
        NatureCode = NormalizeNatureCode(natureCode);
        IsSystem = IsSystem || isSystem;
    }

    private static string NormalizeNatureCode(string value)
    {
        var normalized = Required(value, nameof(value)).Trim().ToUpperInvariant();
        if (!AccountNatureCodes.All.Contains(normalized))
            throw new DomainRuleException("Finance.AccountType.InvalidNatureCode", "The account type nature is not supported.");
        return normalized;
    }
}
