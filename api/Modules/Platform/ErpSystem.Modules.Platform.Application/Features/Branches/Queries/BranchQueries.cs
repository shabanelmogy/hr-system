using ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;

namespace ErpSystem.Modules.Platform.Application.Features.Branches.Queries;

public sealed record GetBranchesQuery : IQuery<PageResponse<BranchItem>>
{
    public const int MaxPageSize = PaginationRequest.MaxClientPageSize;
    public static readonly string[] SearchFields = ["all", "nameAr", "nameEn", "code"];
    public static readonly string[] SearchOperators =
        ["contains", "doesNotContain", "equals", "doesNotEqual", "startsWith", "endsWith"];
    public static readonly string[] Statuses = ["active", "archived", "all"];
    public static readonly string[] SortFields = ["nameEn", "nameAr", "code", "createdOn"];

    public int PageNumber { get; init; } = 1;
    public int PageSize { get; init; } = 10;
    public string? Search { get; init; }
    public string SearchField { get; init; } = "all";
    public string SearchOperator { get; init; } = "contains";
    public string Status { get; init; } = "active";
    public string SortBy { get; init; } = "nameEn";
    public string SortDirection { get; init; } = "asc";
}

public sealed class GetBranchesQueryValidator : AbstractValidator<GetBranchesQuery>
{
    public GetBranchesQueryValidator()
    {
        RuleFor(x => x.PageNumber).GreaterThan(0);
        RuleFor(x => x.PageSize).InclusiveBetween(1, GetBranchesQuery.MaxPageSize);
        RuleFor(x => x.Search).MaximumLength(200);
        RuleFor(x => x.SearchField).NotEmpty().Must(x =>
            GetBranchesQuery.SearchFields.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SearchOperator).NotEmpty().Must(x =>
            GetBranchesQuery.SearchOperators.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.Status).Must(x =>
            GetBranchesQuery.Statuses.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SortBy).Must(x =>
            GetBranchesQuery.SortFields.Contains(x, StringComparer.OrdinalIgnoreCase));
        RuleFor(x => x.SortDirection).Must(x =>
            x.Equals("asc", StringComparison.OrdinalIgnoreCase) ||
            x.Equals("desc", StringComparison.OrdinalIgnoreCase));
    }
}

public sealed class GetBranchesQueryHandler(IBranchStore store)
    : IQueryHandler<GetBranchesQuery, PageResponse<BranchItem>>
{
    public Task<PageResponse<BranchItem>> Handle(GetBranchesQuery request, CancellationToken cancellationToken) =>
        store.GetPageAsync(request, cancellationToken);
}

public sealed record GetBranchByIdQuery(int Id) : IQuery<Result<BranchItem>>;

public sealed class GetBranchByIdQueryValidator : AbstractValidator<GetBranchByIdQuery>
{
    public GetBranchByIdQueryValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}

public sealed class GetBranchByIdQueryHandler(IBranchStore store)
    : IQueryHandler<GetBranchByIdQuery, Result<BranchItem>>
{
    public async Task<Result<BranchItem>> Handle(GetBranchByIdQuery request, CancellationToken cancellationToken)
    {
        var item = await store.GetAsync(request.Id, cancellationToken);
        return item is null
            ? Result.Failure<BranchItem>(new Error("Branches.NotFound", "The branch was not found.", ErrorType.NotFound))
            : Result.Success(item);
    }
}

public sealed record GetBranchLookupQuery : IQuery<IReadOnlyList<BranchLookupItem>>;

public sealed class GetBranchLookupQueryHandler(IBranchStore store)
    : IQueryHandler<GetBranchLookupQuery, IReadOnlyList<BranchLookupItem>>
{
    public Task<IReadOnlyList<BranchLookupItem>> Handle(
        GetBranchLookupQuery request,
        CancellationToken cancellationToken) =>
        store.GetLookupAsync(cancellationToken);
}
