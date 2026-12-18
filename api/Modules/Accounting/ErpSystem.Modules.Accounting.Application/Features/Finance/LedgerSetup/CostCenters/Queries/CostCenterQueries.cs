using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Queries;

public sealed record GetCostCentersQuery : IQuery<PageResponse<CostCenterResponse>>
{
    public const int MaxPageSize = PaginationRequest.MaxClientPageSize;
    public static readonly string[] SearchFields = ["all", "nameAr", "nameEn", "code", "parent"];
    public static readonly string[] SearchOperators =
        ["contains", "doesNotContain", "equals", "doesNotEqual", "startsWith", "endsWith"];
    public static readonly string[] Statuses = ["active", "archived", "all"];
    public static readonly string[] SortFields = ["nameEn", "nameAr", "code", "parent", "createdOn"];

    public int PageNumber { get; init; } = 1;
    public int PageSize { get; init; } = 10;
    public string? Search { get; init; }
    public string SearchField { get; init; } = "all";
    public string SearchOperator { get; init; } = "contains";
    public string Status { get; init; } = "active";
    public string SortBy { get; init; } = "nameEn";
    public string SortDirection { get; init; } = "asc";
    public int? ParentId { get; init; }
}

public sealed class GetCostCentersQueryValidator : AbstractValidator<GetCostCentersQuery>
{
    public GetCostCentersQueryValidator()
    {
        RuleFor(x => x.PageNumber).GreaterThan(0);
        RuleFor(x => x.PageSize).InclusiveBetween(1, GetCostCentersQuery.MaxPageSize);
        RuleFor(x => x.Search).MaximumLength(200);
        RuleFor(x => x.SearchField).NotEmpty().Must(x =>
            GetCostCentersQuery.SearchFields.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SearchOperator).NotEmpty().Must(x =>
            GetCostCentersQuery.SearchOperators.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.Status).Must(x =>
            GetCostCentersQuery.Statuses.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SortBy).Must(x =>
            GetCostCentersQuery.SortFields.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SortDirection).Must(x =>
            x.Equals("asc", StringComparison.OrdinalIgnoreCase) ||
            x.Equals("desc", StringComparison.OrdinalIgnoreCase));
        RuleFor(x => x.ParentId).GreaterThan(0).When(x => x.ParentId.HasValue);
    }
}

public sealed class GetCostCentersQueryHandler(ICostCenterStore store)
    : IQueryHandler<GetCostCentersQuery, PageResponse<CostCenterResponse>>
{
    public Task<PageResponse<CostCenterResponse>> Handle(GetCostCentersQuery request, CancellationToken cancellationToken) =>
        store.GetPageAsync(request, cancellationToken);
}

public sealed record GetCostCenterByIdQuery(int Id) : IQuery<Result<CostCenterResponse>>;

public sealed class GetCostCenterByIdQueryValidator : AbstractValidator<GetCostCenterByIdQuery>
{
    public GetCostCenterByIdQueryValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}

public sealed class GetCostCenterByIdQueryHandler(ICostCenterStore store)
    : IQueryHandler<GetCostCenterByIdQuery, Result<CostCenterResponse>>
{
    private static readonly Error NotFound = new(
        "CostCenters.NotFound",
        "The cost center was not found.",
        ErrorType.NotFound);

    public async Task<Result<CostCenterResponse>> Handle(
        GetCostCenterByIdQuery request,
        CancellationToken cancellationToken)
    {
        var item = await store.GetByIdAsync(request.Id, cancellationToken);
        return item is null ? Result.Failure<CostCenterResponse>(NotFound) : Result.Success(item);
    }
}

public sealed record GetCostCenterLookupQuery : IQuery<IReadOnlyList<CostCenterLookupResponse>>;

public sealed class GetCostCenterLookupQueryHandler(ICostCenterStore store)
    : IQueryHandler<GetCostCenterLookupQuery, IReadOnlyList<CostCenterLookupResponse>>
{
    public Task<IReadOnlyList<CostCenterLookupResponse>> Handle(
        GetCostCenterLookupQuery request,
        CancellationToken cancellationToken) =>
        store.GetLookupAsync(cancellationToken);
}
