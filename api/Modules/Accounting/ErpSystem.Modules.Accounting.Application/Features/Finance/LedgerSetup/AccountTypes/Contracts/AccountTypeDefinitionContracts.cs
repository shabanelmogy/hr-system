namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;

public abstract record AccountTypeDefinitionMutation(string Code, string NameEn, string NameAr, string NatureCode);

public sealed record CreateAccountTypeDefinitionRequest(
    string Code,
    string NameEn,
    string NameAr,
    string NatureCode) : AccountTypeDefinitionMutation(Code, NameEn, NameAr, NatureCode);

public sealed record UpdateAccountTypeDefinitionRequest(
    string Code,
    string NameEn,
    string NameAr,
    string NatureCode,
    string RowVersion) : AccountTypeDefinitionMutation(Code, NameEn, NameAr, NatureCode);

public sealed record AccountTypeDefinitionConcurrencyRequest(string RowVersion);

public sealed record AccountTypeDefinitionResponse(
    int Id,
    string Code,
    string NameEn,
    string NameAr,
    string NatureCode,
    bool IsSystem,
    DateTime CreatedOn,
    DateTime? UpdatedOn,
    bool IsDeleted,
    string RowVersion);

public sealed record AccountTypeDefinitionLookupResponse(
    int Id,
    string Code,
    string NameEn,
    string NameAr,
    string NatureCode,
    bool IsSystem);
