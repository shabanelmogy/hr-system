using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Errors;

public sealed class AccountTypeDefinitionErrors(IStringLocalizer<CreateAccountTypeDefinitionRequest> localizer)
{
    public Error NotFound => new("AccountTypeDefinition.NotFound", localizer["AccountTypeDefinitionNotFound"], ErrorType.NotFound);
    public Error DuplicateCode => new("AccountTypeDefinition.DuplicateCode", localizer["AccountTypeDefinitionDuplicateCode"], ErrorType.Conflict);
    public Error CompanyContextRequired => new("AccountTypeDefinition.CompanyContextRequired", localizer["AccountTypeDefinitionCompanyContextRequired"], ErrorType.Forbidden);
    public Error InUse => new("AccountTypeDefinition.InUse", localizer["AccountTypeDefinitionInUse"], ErrorType.Conflict);
    public Error SystemTypeImmutable => new("AccountTypeDefinition.SystemTypeImmutable", localizer["AccountTypeDefinitionSystemTypeImmutable"], ErrorType.Conflict);
}
