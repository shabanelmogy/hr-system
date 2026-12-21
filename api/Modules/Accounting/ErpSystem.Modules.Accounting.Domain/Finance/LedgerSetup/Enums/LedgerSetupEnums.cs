namespace ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Enums;

public enum AccountType
{
    Asset = 1,
    Liability = 2,
    Equity = 3,
    Revenue = 4,
    Expense = 5,
    OffBalance = 6
}

public enum CoaOnboardingTemplate
{
    Blank = 1,
    EgyptStandard = 2,
    SaudiStandard = 3
}

public enum ManualPostingPolicy
{
    Allowed = 1,
    Restricted = 2,
    Blocked = 3
}

public enum AccountCurrencyPolicy
{
    Any = 1,
    FunctionalOnly = 2,
    SpecificCurrency = 3
}

public enum DimensionRequirementPolicy
{
    Optional = 1,
    Required = 2,
    Forbidden = 3
}

public enum DimensionValueSourceKind
{
    AccountingOwned = 1
}

public enum JournalNumberingResetPolicy
{
    Never = 1,
    FiscalYear = 2
}

public enum JournalApprovalPolicy
{
    None = 1,
    Single = 2,
    MultiLevel = 3
}

public enum AccountMappingSourceType
{
    Company = 1
}

public enum PostingProfileContextType
{
    Company = 1
}

public enum AccountResolutionStatus
{
    Resolved = 1,
    Missing = 2,
    Ambiguous = 3
}
