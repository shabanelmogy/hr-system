using System.Linq.Expressions;
using ErpSystem.BuildingBlocks.Application.Common.Errors;
using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.CostCenters.Queries;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;

public sealed class CostCenterStore(
    AccountingDbContext context,
    ICurrentActor currentActor,
    TimeProvider timeProvider) : ICostCenterStore
{
    private static readonly Error CompanyContextRequired = new(
        "CostCenters.CompanyContextRequired",
        "An active tenant and company context is required.",
        ErrorType.Validation);

    private static readonly Error NotFound = new(
        "CostCenters.NotFound",
        "The cost center was not found.",
        ErrorType.NotFound);

    private static readonly Error Duplicate = new(
        "CostCenters.Duplicate",
        "A cost center with the same code or name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateCode = new(
        "CostCenters.DuplicateCode",
        "A cost center with the same code already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateNameEn = new(
        "CostCenters.DuplicateNameEn",
        "A cost center with the same English name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateNameAr = new(
        "CostCenters.DuplicateNameAr",
        "A cost center with the same Arabic name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error ParentNotFound = new(
        "CostCenters.ParentNotFound",
        "The selected parent cost center does not exist or is archived in the current company.",
        ErrorType.Validation);

    private static readonly Error InvalidHierarchy = new(
        "CostCenters.RecursiveHierarchy",
        "The requested change would create an invalid or recursive cost center hierarchy.",
        ErrorType.Validation);

    private static readonly Error InUse = new(
        "CostCenters.InUse",
        "The cost center cannot be archived while it has active child cost centers.",
        ErrorType.Validation);

    public async Task<PageResponse<CostCenterResponse>> GetPageAsync(
        GetCostCentersQuery query,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
        {
            var empty = new PagedList<CostCenterResponse>(
                [],
                0,
                query.PageNumber,
                query.PageSize,
                GetCostCentersQuery.MaxPageSize);
            return new PageResponse<CostCenterResponse>(empty, empty.MetaData);
        }

        var filtered = BuildFilteredQuery(query);
        var totalCount = await filtered.CountAsync(cancellationToken);
        var items = await ProjectCostCenters(
                filtered
                    .Skip((query.PageNumber - 1) * query.PageSize)
                    .Take(query.PageSize))
            .ToListAsync(cancellationToken);

        var page = new PagedList<CostCenterResponse>(
            items,
            totalCount,
            query.PageNumber,
            query.PageSize,
            GetCostCentersQuery.MaxPageSize);
        return new PageResponse<CostCenterResponse>(page, page.MetaData);
    }

    internal IQueryable<CostCenter> BuildFilteredQuery(GetCostCentersQuery query)
    {
        var filtered = ApplyStatusFilter(context.CostCenters.AsNoTracking(), query.Status);
        if (query.ParentId.HasValue)
            filtered = filtered.Where(item => item.ParentCostCenterId == query.ParentId.Value);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim().ToUpperInvariant();
            filtered = ApplySearch(filtered, query.SearchField, query.SearchOperator, search);
        }

        return ApplyOrdering(filtered, query.SortBy, query.SortDirection);
    }

    internal IQueryable<CostCenterResponse> BuildPageQuery(GetCostCentersQuery query) =>
        ProjectCostCenters(
            BuildFilteredQuery(query)
                .Skip((query.PageNumber - 1) * query.PageSize)
                .Take(query.PageSize));

    internal IQueryable<CostCenterResponse> BuildByIdQuery(int id) =>
        ProjectCostCenters(context.CostCenters.AsNoTracking().Where(item => item.Id == id));

    public async Task<IReadOnlyList<CostCenterLookupResponse>> GetLookupAsync(CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return [];

        return await context.CostCenters
            .AsNoTracking()
            .Where(item => !item.IsDeleted)
            .OrderBy(item => item.NameEn)
            .ThenBy(item => item.Id)
            .Select(item => new CostCenterLookupResponse(item.Id, item.CostCenterCode, item.NameEn, item.NameAr))
            .ToListAsync(cancellationToken);
    }

    public async Task<CostCenterResponse?> GetByIdAsync(int id, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope() || id <= 0)
            return null;

        return await BuildByIdQuery(id).FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Result<CostCenterResponse>> CreateAsync(
        CostCenterMutationRequest request,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<CostCenterResponse>(CompanyContextRequired);

        var duplicateError = await CheckDuplicateAsync(request, null, cancellationToken);
        if (duplicateError is not null)
            return Result.Failure<CostCenterResponse>(duplicateError);

        if (!await ParentIsValidAsync(request.ParentCostCenterId, null, cancellationToken))
            return Result.Failure<CostCenterResponse>(ParentNotFound);

        try
        {
            var entity = new CostCenter(request.Code, request.NameEn, request.NameAr, request.ParentCostCenterId);
            entity.UpdateDetails(request.DescriptionEn, request.DescriptionAr, request.ManagerId);
            context.CostCenters.Add(entity);
            await context.SaveChangesAsync(cancellationToken);

            var created = await GetByIdAsync(entity.Id, cancellationToken)
                ?? throw new InvalidOperationException("The created cost center could not be read.");
            return Result.Success(created);
        }
        catch (Exception exception) when (IsDomainValidation(exception))
        {
            return Result.Failure<CostCenterResponse>(Validation(exception));
        }
    }

    public async Task<Result<CostCenterBulkCreateResponse>> CreateBulkAsync(
        IReadOnlyList<CostCenterMutationRequest> requests,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<CostCenterBulkCreateResponse>(CompanyContextRequired);

        if (requests is null || requests.Count == 0)
        {
            return Result.Failure<CostCenterBulkCreateResponse>(new Error(
                "CostCenters.EmptyImport",
                "At least one cost center is required.",
                ErrorType.Validation));
        }

        try
        {
            return await context.ExecuteAtomicallyAsync(
                [$"accounting:cost-centers:{currentActor.TenantId}:{currentActor.CompanyId}"],
                async token =>
                {
                    var identityKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    foreach (var request in requests)
                    {
                        var hasInBatchConflict =
                            !identityKeys.Add("code|" + request.Code.Trim().ToUpperInvariant()) ||
                            !identityKeys.Add("name-en|" + request.NameEn.Trim().ToUpperInvariant()) ||
                            !identityKeys.Add("name-ar|" + request.NameAr.Trim().ToUpperInvariant());

                        if (hasInBatchConflict || await CheckDuplicateAsync(request, null, token) is not null)
                            throw new BulkCreateFailureException(Duplicate);

                        if (!await ParentIsValidAsync(request.ParentCostCenterId, null, token))
                            throw new BulkCreateFailureException(ParentNotFound);

                        try
                        {
                            var entity = new CostCenter(
                                request.Code,
                                request.NameEn,
                                request.NameAr,
                                request.ParentCostCenterId);
                            entity.UpdateDetails(request.DescriptionEn, request.DescriptionAr, request.ManagerId);
                            context.CostCenters.Add(entity);
                        }
                        catch (Exception exception) when (IsDomainValidation(exception))
                        {
                            throw new BulkCreateFailureException(Validation(exception));
                        }
                    }

                    await context.SaveChangesAsync(token);
                    return Result.Success(new CostCenterBulkCreateResponse(requests.Count));
                },
                cancellationToken);
        }
        catch (DbUpdateException)
        {
            return Result.Failure<CostCenterBulkCreateResponse>(Duplicate);
        }
        catch (BulkCreateFailureException exception)
        {
            return Result.Failure<CostCenterBulkCreateResponse>(exception.Error);
        }
    }

    public async Task<Result<CostCenterResponse>> UpdateAsync(
        int id,
        CostCenterMutationRequest request,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<CostCenterResponse>(CompanyContextRequired);

        var entity = await context.CostCenters.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (entity is null || entity.IsDeleted)
            return Result.Failure<CostCenterResponse>(NotFound);

        var duplicateError = await CheckDuplicateAsync(request, id, cancellationToken);
        if (duplicateError is not null)
            return Result.Failure<CostCenterResponse>(duplicateError);

        if (!await ParentIsValidAsync(request.ParentCostCenterId, id, cancellationToken))
            return Result.Failure<CostCenterResponse>(ParentNotFound);

        if (!await HierarchyIsValidAsync(id, request.ParentCostCenterId, cancellationToken))
            return Result.Failure<CostCenterResponse>(InvalidHierarchy);

        try
        {
            entity.UpdateIdentity(request.Code, request.NameEn, request.NameAr);
            entity.ChangeParent(request.ParentCostCenterId);
            entity.UpdateDetails(request.DescriptionEn, request.DescriptionAr, request.ManagerId);
            await context.SaveChangesAsync(cancellationToken);

            var updated = await GetByIdAsync(id, cancellationToken)
                ?? throw new InvalidOperationException("The updated cost center could not be read.");
            return Result.Success(updated);
        }
        catch (Exception exception) when (IsDomainValidation(exception))
        {
            return Result.Failure<CostCenterResponse>(Validation(exception));
        }
    }

    public async Task<Result> ArchiveAsync(int id, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure(CompanyContextRequired);

        var entity = await context.CostCenters.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (entity is null)
            return Result.Failure(NotFound);

        if (entity.IsDeleted)
            return Result.Success();

        var hasActiveChildren = await context.CostCenters.AnyAsync(
            item => item.ParentCostCenterId == id && !item.IsDeleted,
            cancellationToken);
        if (hasActiveChildren)
            return Result.Failure(InUse);

        entity.IsDeleted = true;
        entity.DeletedById = currentActor.UserId;
        entity.DeletedByPc = Environment.MachineName;
        entity.DeletedOn = timeProvider.GetUtcNow().UtcDateTime;
        await context.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> RestoreAsync(int id, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure(CompanyContextRequired);

        var entity = await context.CostCenters.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (entity is null)
            return Result.Failure(NotFound);

        if (!entity.IsDeleted)
            return Result.Success();

        if (!await ParentIsValidAsync(entity.ParentCostCenterId, id, cancellationToken))
            return Result.Failure(ParentNotFound);

        entity.IsDeleted = false;
        entity.DeletedById = null;
        entity.DeletedByPc = null;
        entity.DeletedOn = null;
        await context.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private bool HasCompanyScope() =>
        !string.IsNullOrWhiteSpace(currentActor.TenantId) &&
        currentActor.CompanyId.GetValueOrDefault() > 0;

    private static IQueryable<CostCenterResponse> ProjectCostCenters(IQueryable<CostCenter> source) =>
        source.Select(item => new CostCenterResponse(
            item.Id,
            item.CostCenterCode,
            item.NameEn,
            item.NameAr,
            item.IsDeleted,
            item.CreatedOn,
            item.UpdatedOn,
            item.DescriptionEn,
            item.DescriptionAr,
            item.ParentCostCenterId,
            item.ParentCostCenter == null ? null : item.ParentCostCenter.NameEn,
            item.ParentCostCenter == null ? null : item.ParentCostCenter.NameAr,
            item.ManagerId));

    private async Task<Error?> CheckDuplicateAsync(
        CostCenterMutationRequest request,
        int? excludedId,
        CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var nameEn = request.NameEn.Trim().ToUpperInvariant();
        var nameAr = request.NameAr.Trim().ToUpperInvariant();

        var query = context.CostCenters.AsNoTracking()
            .Where(item => !excludedId.HasValue || item.Id != excludedId.Value);

        if (await query.AnyAsync(item => item.CostCenterCode == code, cancellationToken))
            return DuplicateCode;
        if (await query.AnyAsync(item => item.NameEn.ToUpper() == nameEn, cancellationToken))
            return DuplicateNameEn;
        if (await query.AnyAsync(item => item.NameAr.ToUpper() == nameAr, cancellationToken))
            return DuplicateNameAr;

        return null;
    }

    private async Task<bool> ParentIsValidAsync(
        int? parentCostCenterId,
        int? currentId,
        CancellationToken cancellationToken)
    {
        if (!parentCostCenterId.HasValue)
            return true;

        return await context.CostCenters.AsNoTracking().AnyAsync(
            item => item.Id == parentCostCenterId.Value &&
                    (!currentId.HasValue || item.Id != currentId.Value) &&
                    !item.IsDeleted,
            cancellationToken);
    }

    private async Task<bool> HierarchyIsValidAsync(
        int costCenterId,
        int? parentId,
        CancellationToken cancellationToken)
    {
        var visited = new HashSet<int> { costCenterId };
        var current = parentId;
        while (current.HasValue)
        {
            if (!visited.Add(current.Value))
                return false;

            current = await context.CostCenters
                .AsNoTracking()
                .Where(item => item.Id == current.Value)
                .Select(item => item.ParentCostCenterId)
                .FirstOrDefaultAsync(cancellationToken);
        }

        return true;
    }

    private static IQueryable<CostCenter> ApplyStatusFilter(
        IQueryable<CostCenter> query,
        string status) =>
        status.ToUpperInvariant() switch
        {
            "ARCHIVED" => query.Where(item => item.IsDeleted),
            "ALL" => query,
            _ => query.Where(item => !item.IsDeleted)
        };

    private static IQueryable<CostCenter> ApplyOrdering(
        IQueryable<CostCenter> query,
        string sortBy,
        string sortDirection)
    {
        var descending = sortDirection.Equals("desc", StringComparison.OrdinalIgnoreCase);
        return (sortBy.ToUpperInvariant(), descending) switch
        {
            ("NAMEAR", true) => query.OrderByDescending(item => item.NameAr).ThenByDescending(item => item.Id),
            ("NAMEAR", false) => query.OrderBy(item => item.NameAr).ThenBy(item => item.Id),
            ("CODE", true) => query.OrderByDescending(item => item.CostCenterCode).ThenByDescending(item => item.Id),
            ("CODE", false) => query.OrderBy(item => item.CostCenterCode).ThenBy(item => item.Id),
            ("CREATEDON", true) => query.OrderByDescending(item => item.CreatedOn).ThenByDescending(item => item.Id),
            ("CREATEDON", false) => query.OrderBy(item => item.CreatedOn).ThenBy(item => item.Id),
            ("PARENT", true) => query.OrderByDescending(item => item.ParentCostCenter == null ? string.Empty : item.ParentCostCenter.NameEn).ThenByDescending(item => item.Id),
            ("PARENT", false) => query.OrderBy(item => item.ParentCostCenter == null ? string.Empty : item.ParentCostCenter.NameEn).ThenBy(item => item.Id),
            ("NAMEEN", true) => query.OrderByDescending(item => item.NameEn).ThenByDescending(item => item.Id),
            _ => query.OrderBy(item => item.NameEn).ThenBy(item => item.Id)
        };
    }

    private static IQueryable<CostCenter> ApplySearch(
        IQueryable<CostCenter> query,
        string field,
        string searchOperator,
        string search)
    {
        var normalizedField = field.ToUpperInvariant();
        var normalizedOperator = searchOperator.ToUpperInvariant();
        Expression<Func<CostCenter, string?>>[] selectors = normalizedField switch
        {
            "NAMEAR" => [item => item.NameAr],
            "NAMEEN" => [item => item.NameEn],
            "CODE" => [item => item.CostCenterCode],
            "PARENT" =>
            [
                item => item.ParentCostCenter == null ? null : item.ParentCostCenter.NameEn,
                item => item.ParentCostCenter == null ? null : item.ParentCostCenter.NameAr
            ],
            _ =>
            [
                item => item.CostCenterCode,
                item => item.NameEn,
                item => item.NameAr,
                item => item.ParentCostCenter == null ? null : item.ParentCostCenter.NameEn,
                item => item.ParentCostCenter == null ? null : item.ParentCostCenter.NameAr
            ]
        };

        var parameter = Expression.Parameter(typeof(CostCenter), "item");
        var searchValue = Expression.Constant(search);
        var negative = normalizedOperator is "DOESNOTCONTAIN" or "DOESNOTEQUAL";
        Expression? predicate = null;

        foreach (var selector in selectors)
        {
            var body = new ParameterReplaceVisitor(selector.Parameters[0], parameter).Visit(selector.Body);
            var value = Expression.Coalesce(body, Expression.Constant(string.Empty));
            var normalizedValue = Expression.Call(value, nameof(string.ToUpper), Type.EmptyTypes);
            Expression comparison = normalizedOperator switch
            {
                "EQUALS" or "DOESNOTEQUAL" => Expression.Equal(normalizedValue, searchValue),
                "STARTSWITH" => Expression.Call(normalizedValue, nameof(string.StartsWith), Type.EmptyTypes, searchValue),
                "ENDSWITH" => Expression.Call(normalizedValue, nameof(string.EndsWith), Type.EmptyTypes, searchValue),
                _ => Expression.Call(normalizedValue, nameof(string.Contains), Type.EmptyTypes, searchValue)
            };
            if (negative)
                comparison = Expression.Not(comparison);

            predicate = predicate is null
                ? comparison
                : negative
                    ? Expression.AndAlso(predicate, comparison)
                    : Expression.OrElse(predicate, comparison);
        }

        predicate ??= Expression.Constant(negative);
        return query.Where(Expression.Lambda<Func<CostCenter, bool>>(predicate, parameter));
    }

    private sealed class ParameterReplaceVisitor(ParameterExpression source, ParameterExpression target) : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node) =>
            node == source ? target : base.VisitParameter(node);
    }

    private static bool IsDomainValidation(Exception exception) =>
        exception is DomainRuleException or ArgumentException;

    private static Error Validation(Exception exception) => new(
        exception is DomainRuleException domain ? domain.Code : "CostCenters.InvalidValue",
        exception.Message,
        ErrorType.Validation);

    private sealed class BulkCreateFailureException(Error error) : Exception(error.Description)
    {
        public Error Error { get; } = error;
    }
}
