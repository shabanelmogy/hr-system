using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Queries;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Abstractions;

public interface IAccountTypeDefinitionReadStore
{
    Task<PageResponse<AccountTypeDefinitionResponse>> GetPageAsync(GetAccountTypeDefinitionsQuery criteria, CancellationToken cancellationToken);
    Task<AccountTypeDefinitionResponse?> GetByIdAsync(int id, CancellationToken cancellationToken);
    Task<IReadOnlyList<AccountTypeDefinitionLookupResponse>> GetLookupAsync(CancellationToken cancellationToken);
}

public interface IAccountTypeDefinitionWriteStore
{
    void Add(AccountTypeDefinition definition);
    Task<AccountTypeDefinition?> GetForUpdateAsync(int id, CancellationToken cancellationToken);
    Task<bool> CodeExistsAsync(string code, int? excludedId, CancellationToken cancellationToken);
    Task<bool> IsReferencedAsync(int id, CancellationToken cancellationToken);
    void ApplyOriginalRowVersion(AccountTypeDefinition definition, byte[] rowVersion);
}
