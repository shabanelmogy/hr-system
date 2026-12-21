using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Errors;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Queries;

public sealed record GetAccountTypeDefinitionsQuery : IQuery<PageResponse<AccountTypeDefinitionResponse>>
{
    public int PageNumber { get; init; } = 1;
    public int PageSize { get; init; } = 25;
    public string? Search { get; init; }
    public string SearchField { get; init; } = "all";
    public string SearchOperator { get; init; } = "contains";
    public string RecordStatus { get; init; } = "active";
    public string SortBy { get; init; } = "code";
    public string SortDirection { get; init; } = "asc";
}

public sealed class GetAccountTypeDefinitionsQueryValidator : AbstractValidator<GetAccountTypeDefinitionsQuery>
{
    private static readonly string[] SearchFields = ["all", "code", "nameAr", "nameEn", "natureCode"];
    private static readonly string[] SearchOperators = ["contains", "doesNotContain", "equals", "doesNotEqual", "startsWith", "endsWith"];
    private static readonly string[] RecordStatuses = ["active", "archived", "all"];
    private static readonly string[] SortColumns = ["code", "nameAr", "nameEn", "natureCode", "createdOn"];

    public GetAccountTypeDefinitionsQueryValidator()
    {
        RuleFor(query => query.PageNumber).GreaterThan(0);
        RuleFor(query => query.PageSize).InclusiveBetween(1, PaginationRequest.MaxClientPageSize);
        RuleFor(query => query.Search).MaximumLength(200);
        RuleFor(query => query.SearchField).Must(value => SearchFields.Contains(value, StringComparer.OrdinalIgnoreCase));
        RuleFor(query => query.SearchOperator).Must(value => SearchOperators.Contains(value, StringComparer.OrdinalIgnoreCase));
        RuleFor(query => query.RecordStatus).Must(value => RecordStatuses.Contains(value, StringComparer.OrdinalIgnoreCase));
        RuleFor(query => query.SortBy).Must(value => SortColumns.Contains(value, StringComparer.OrdinalIgnoreCase));
        RuleFor(query => query.SortDirection).Must(value => value.Equals("asc", StringComparison.OrdinalIgnoreCase) || value.Equals("desc", StringComparison.OrdinalIgnoreCase));
    }
}

public sealed class GetAccountTypeDefinitionsQueryHandler(IAccountTypeDefinitionReadStore readStore)
    : IQueryHandler<GetAccountTypeDefinitionsQuery, PageResponse<AccountTypeDefinitionResponse>>
{
    public Task<PageResponse<AccountTypeDefinitionResponse>> Handle(GetAccountTypeDefinitionsQuery request, CancellationToken cancellationToken) =>
        readStore.GetPageAsync(request, cancellationToken);
}

public sealed record GetAccountTypeDefinitionByIdQuery(int Id) : IQuery<Result<AccountTypeDefinitionResponse>>;

public sealed class GetAccountTypeDefinitionByIdQueryValidator : AbstractValidator<GetAccountTypeDefinitionByIdQuery>
{
    public GetAccountTypeDefinitionByIdQueryValidator() => RuleFor(query => query.Id).GreaterThan(0);
}

public sealed class GetAccountTypeDefinitionByIdQueryHandler(IAccountTypeDefinitionReadStore readStore, AccountTypeDefinitionErrors errors)
    : IQueryHandler<GetAccountTypeDefinitionByIdQuery, Result<AccountTypeDefinitionResponse>>
{
    public async Task<Result<AccountTypeDefinitionResponse>> Handle(GetAccountTypeDefinitionByIdQuery request, CancellationToken cancellationToken)
    {
        var response = await readStore.GetByIdAsync(request.Id, cancellationToken);
        return response is null ? Result.Failure<AccountTypeDefinitionResponse>(errors.NotFound) : Result.Success(response);
    }
}

public sealed record GetAccountTypeDefinitionLookupQuery : IQuery<IReadOnlyList<AccountTypeDefinitionLookupResponse>>;

public sealed class GetAccountTypeDefinitionLookupQueryHandler(IAccountTypeDefinitionReadStore readStore)
    : IQueryHandler<GetAccountTypeDefinitionLookupQuery, IReadOnlyList<AccountTypeDefinitionLookupResponse>>
{
    public Task<IReadOnlyList<AccountTypeDefinitionLookupResponse>> Handle(GetAccountTypeDefinitionLookupQuery request, CancellationToken cancellationToken) =>
        readStore.GetLookupAsync(cancellationToken);
}
