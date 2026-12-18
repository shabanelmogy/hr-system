using System.Linq.Expressions;
using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.BuildingBlocks.Domain.Exceptions;
using ErpSystem.Modules.Platform.Application.Features.Branches.Contracts;
using ErpSystem.Modules.Platform.Application.Features.Branches.Queries;
using ErpSystem.Modules.Platform.Domain.Companies.Entities;

namespace ErpSystem.Modules.Platform.Infrastructure.Features.Branches;

internal sealed class BranchStore(
    PlatformDbContext context,
    ICurrentActor currentActor,
    TimeProvider timeProvider) : IBranchStore
{
    private static readonly Error CompanyContextRequired = new(
        "Branches.CompanyContextRequired",
        "An active tenant and company context is required.",
        ErrorType.Validation);

    private static readonly Error NotFound = new(
        "Branches.NotFound",
        "The branch was not found.",
        ErrorType.NotFound);

    private static readonly Error Duplicate = new(
        "Branches.Duplicate",
        "A branch with the same code or name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateCode = new(
        "Branches.DuplicateCode",
        "A branch with the same code already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateNameEn = new(
        "Branches.DuplicateNameEn",
        "A branch with the same English name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error DuplicateNameAr = new(
        "Branches.DuplicateNameAr",
        "A branch with the same Arabic name already exists in the current company.",
        ErrorType.Conflict);

    private static readonly Error HeadquartersExists = new(
        "Branches.HeadquartersExists",
        "Only one active headquarters branch is allowed per company.",
        ErrorType.Conflict);

    private static readonly Error CannotArchiveOnlyHeadquarters = new(
        "Branches.CannotArchiveOnlyHeadquarters",
        "The only active headquarters branch cannot be archived.",
        ErrorType.Validation);

    public async Task<PageResponse<BranchItem>> GetPageAsync(
        GetBranchesQuery query,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
        {
            var empty = new PagedList<BranchItem>(
                [],
                0,
                query.PageNumber,
                query.PageSize,
                GetBranchesQuery.MaxPageSize);
            return new PageResponse<BranchItem>(empty, empty.MetaData);
        }

        var filtered = ApplyStatusFilter(ProjectBranches(), query.Status);
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim().ToUpperInvariant();
            filtered = ApplySearch(filtered, query.SearchField, query.SearchOperator, search);
        }

        filtered = ApplyOrdering(filtered, query.SortBy, query.SortDirection);
        var count = await filtered.CountAsync(cancellationToken);
        var items = await filtered
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        var page = new PagedList<BranchItem>(
            items,
            count,
            query.PageNumber,
            query.PageSize,
            GetBranchesQuery.MaxPageSize);
        return new PageResponse<BranchItem>(page, page.MetaData);
    }

    public async Task<IReadOnlyList<BranchLookupItem>> GetLookupAsync(CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return [];

        return await context.Branches
            .AsNoTracking()
            .Where(branch => !branch.IsDeleted && branch.IsActive)
            .OrderBy(branch => branch.NameEn)
            .ThenBy(branch => branch.Id)
            .Select(branch => new BranchLookupItem(
                branch.Id,
                branch.BranchCode,
                branch.NameEn,
                branch.NameAr))
            .ToListAsync(cancellationToken);
    }

    public Task<BranchItem?> GetAsync(int id, CancellationToken cancellationToken) =>
        HasCompanyScope()
            ? ProjectBranches().FirstOrDefaultAsync(branch => branch.Id == id, cancellationToken)
            : Task.FromResult<BranchItem?>(null);

    public async Task<Result<BranchItem>> CreateAsync(
        BranchMutationRequest request,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<BranchItem>(CompanyContextRequired);

        var duplicateError = await CheckDuplicateAsync(request, null, cancellationToken);
        if (duplicateError is not null)
            return Result.Failure<BranchItem>(duplicateError);

        if (request.IsHeadquarters &&
            await context.Branches.AnyAsync(x => !x.IsDeleted && x.IsHeadquarters, cancellationToken))
        {
            return Result.Failure<BranchItem>(HeadquartersExists);
        }

        try
        {
            var entity = CreateEntity(request);
            context.Branches.Add(entity);
            await context.SaveChangesAsync(cancellationToken);
            var item = await GetAsync(entity.Id, cancellationToken)
                ?? throw new InvalidOperationException("The created branch could not be read.");
            return Result.Success(item);
        }
        catch (Exception exception) when (IsDomainValidation(exception))
        {
            return Result.Failure<BranchItem>(Validation(exception));
        }
    }

    public async Task<Result<BranchBulkCreateResponse>> CreateBulkAsync(
        IReadOnlyList<BranchMutationRequest> requests,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<BranchBulkCreateResponse>(CompanyContextRequired);

        if (requests is null || requests.Count == 0)
        {
            return Result.Failure<BranchBulkCreateResponse>(new Error(
                "Branches.EmptyImport",
                "At least one branch is required.",
                ErrorType.Validation));
        }

        try
        {
            return await context.ExecuteAtomicallyAsync(
                [$"platform-branches:{currentActor.TenantId}:{currentActor.CompanyId}"],
                async token =>
                {
                    var identityKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    var headquartersRequested = false;

                    foreach (var request in requests)
                    {
                        var normalizedCode = request.Code.Trim().ToUpperInvariant();
                        var hasInFileConflict =
                            !identityKeys.Add("code|" + normalizedCode) ||
                            !identityKeys.Add("name-en|" + request.NameEn.Trim().ToUpperInvariant()) ||
                            !identityKeys.Add("name-ar|" + request.NameAr.Trim().ToUpperInvariant());

                        if (hasInFileConflict || await CheckDuplicateAsync(request, null, token) is not null)
                            throw new BulkCreateFailureException(Duplicate);

                        if (request.IsHeadquarters)
                        {
                            if (headquartersRequested ||
                                await context.Branches.AnyAsync(x => !x.IsDeleted && x.IsHeadquarters, token))
                            {
                                throw new BulkCreateFailureException(HeadquartersExists);
                            }

                            headquartersRequested = true;
                        }

                        try
                        {
                            context.Branches.Add(CreateEntity(request));
                        }
                        catch (Exception exception) when (IsDomainValidation(exception))
                        {
                            throw new BulkCreateFailureException(Validation(exception));
                        }
                    }

                    try
                    {
                        await context.SaveChangesAsync(token);
                    }
                    catch (Exception exception) when (IsDomainValidation(exception))
                    {
                        throw new BulkCreateFailureException(Validation(exception));
                    }

                    return Result.Success(new BranchBulkCreateResponse(requests.Count));
                },
                cancellationToken);
        }
        catch (DbUpdateException)
        {
            return Result.Failure<BranchBulkCreateResponse>(Duplicate);
        }
        catch (BulkCreateFailureException exception)
        {
            return Result.Failure<BranchBulkCreateResponse>(exception.Error);
        }
    }

    public async Task<Result<BranchItem>> UpdateAsync(
        int id,
        BranchMutationRequest request,
        CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<BranchItem>(CompanyContextRequired);

        var entity = await context.Branches.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null || entity.IsDeleted)
            return Result.Failure<BranchItem>(NotFound);

        var duplicateError = await CheckDuplicateAsync(request, id, cancellationToken);
        if (duplicateError is not null)
            return Result.Failure<BranchItem>(duplicateError);

        if (request.IsHeadquarters &&
            await context.Branches.AnyAsync(x => x.Id != id && !x.IsDeleted && x.IsHeadquarters, cancellationToken))
        {
            return Result.Failure<BranchItem>(HeadquartersExists);
        }

        try
        {
            entity.UpdateIdentity(
                request.Code,
                request.NameEn,
                request.NameAr,
                string.IsNullOrWhiteSpace(request.TimeZoneId) ? "UTC" : request.TimeZoneId,
                request.OpenedOn ?? entity.OpenedOn);
            entity.UpdateContact(request.Email, request.Phone);
            entity.SetHeadquarters(request.IsHeadquarters);

            await context.SaveChangesAsync(cancellationToken);
            var item = await GetAsync(id, cancellationToken)
                ?? throw new InvalidOperationException("The updated branch could not be read.");
            return Result.Success(item);
        }
        catch (Exception exception) when (IsDomainValidation(exception))
        {
            return Result.Failure<BranchItem>(Validation(exception));
        }
    }

    public async Task<Result> ArchiveAsync(int id, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure(CompanyContextRequired);

        var entity = await context.Branches.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null)
            return Result.Failure(NotFound);

        if (entity.IsDeleted)
            return Result.Success();

        if (entity.IsHeadquarters &&
            !await context.Branches.AnyAsync(x => x.Id != id && !x.IsDeleted && x.IsHeadquarters, cancellationToken))
        {
            return Result.Failure(CannotArchiveOnlyHeadquarters);
        }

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

        var entity = await context.Branches.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null)
            return Result.Failure(NotFound);

        if (!entity.IsDeleted)
            return Result.Success();

        if (entity.IsHeadquarters &&
            await context.Branches.AnyAsync(x => x.Id != id && !x.IsDeleted && x.IsHeadquarters, cancellationToken))
        {
            return Result.Failure(HeadquartersExists);
        }

        entity.IsDeleted = false;
        entity.DeletedById = null;
        entity.DeletedByPc = null;
        entity.DeletedOn = null;

        await context.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<BranchItem>> CloseAsync(int id, DateOnly closedOn, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<BranchItem>(CompanyContextRequired);

        var entity = await context.Branches.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null || entity.IsDeleted)
            return Result.Failure<BranchItem>(NotFound);

        try
        {
            entity.Close(closedOn);
            await context.SaveChangesAsync(cancellationToken);
            var item = await GetAsync(id, cancellationToken)
                ?? throw new InvalidOperationException("The closed branch could not be read.");
            return Result.Success(item);
        }
        catch (Exception exception) when (IsDomainValidation(exception))
        {
            return Result.Failure<BranchItem>(Validation(exception));
        }
    }

    public async Task<Result<BranchItem>> ReopenAsync(int id, CancellationToken cancellationToken)
    {
        if (!HasCompanyScope())
            return Result.Failure<BranchItem>(CompanyContextRequired);

        var entity = await context.Branches.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null || entity.IsDeleted)
            return Result.Failure<BranchItem>(NotFound);

        entity.Reopen();
        await context.SaveChangesAsync(cancellationToken);
        var item = await GetAsync(id, cancellationToken)
            ?? throw new InvalidOperationException("The reopened branch could not be read.");
        return Result.Success(item);
    }

    private bool HasCompanyScope() =>
        !string.IsNullOrWhiteSpace(currentActor.TenantId) && currentActor.CompanyId is > 0;

    private Branch CreateEntity(BranchMutationRequest request)
    {
        var branch = new Branch(
            request.Code,
            request.NameEn,
            request.NameAr,
            string.IsNullOrWhiteSpace(request.TimeZoneId) ? "UTC" : request.TimeZoneId,
            request.OpenedOn ?? DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime));
        branch.UpdateContact(request.Email, request.Phone);
        branch.SetHeadquarters(request.IsHeadquarters);
        return branch;
    }

    private IQueryable<BranchItem> ProjectBranches() =>
        context.Branches
            .AsNoTracking()
            .Select(branch => new BranchItem(
                branch.Id,
                branch.BranchCode,
                branch.NameEn,
                branch.NameAr,
                branch.IsDeleted,
                branch.CreatedOn,
                branch.UpdatedOn,
                branch.TimeZoneId,
                branch.OpenedOn,
                branch.ClosedOn,
                branch.Email,
                branch.Phone,
                branch.IsHeadquarters,
                branch.IsActive));

    private async Task<Error?> CheckDuplicateAsync(
        BranchMutationRequest request,
        int? excludedId,
        CancellationToken cancellationToken)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        var nameEn = request.NameEn.Trim().ToUpperInvariant();
        var nameAr = request.NameAr.Trim().ToUpperInvariant();
        var query = context.Branches.AsNoTracking().Where(branch => !excludedId.HasValue || branch.Id != excludedId.Value);

        if (await query.AnyAsync(branch => branch.BranchCode == code, cancellationToken))
            return DuplicateCode;
        if (await query.AnyAsync(branch => branch.NameEn.ToUpper() == nameEn, cancellationToken))
            return DuplicateNameEn;
        if (await query.AnyAsync(branch => branch.NameAr.ToUpper() == nameAr, cancellationToken))
            return DuplicateNameAr;

        return null;
    }

    private static IQueryable<BranchItem> ApplyStatusFilter(IQueryable<BranchItem> query, string status) =>
        status.ToUpperInvariant() switch
        {
            "ARCHIVED" => query.Where(branch => branch.IsDeleted),
            "ALL" => query,
            _ => query.Where(branch => !branch.IsDeleted)
        };

    private static IQueryable<BranchItem> ApplyOrdering(
        IQueryable<BranchItem> query,
        string sortBy,
        string sortDirection)
    {
        var descending = sortDirection.Equals("desc", StringComparison.OrdinalIgnoreCase);
        return (sortBy.ToUpperInvariant(), descending) switch
        {
            ("NAMEAR", true) => query.OrderByDescending(x => x.NameAr).ThenByDescending(x => x.Id),
            ("NAMEAR", false) => query.OrderBy(x => x.NameAr).ThenBy(x => x.Id),
            ("CODE", true) => query.OrderByDescending(x => x.Code).ThenByDescending(x => x.Id),
            ("CODE", false) => query.OrderBy(x => x.Code).ThenBy(x => x.Id),
            ("CREATEDON", true) => query.OrderByDescending(x => x.CreatedOn).ThenByDescending(x => x.Id),
            ("CREATEDON", false) => query.OrderBy(x => x.CreatedOn).ThenBy(x => x.Id),
            ("NAMEEN", true) => query.OrderByDescending(x => x.NameEn).ThenByDescending(x => x.Id),
            _ => query.OrderBy(x => x.NameEn).ThenBy(x => x.Id)
        };
    }

    private static IQueryable<BranchItem> ApplySearch(
        IQueryable<BranchItem> query,
        string field,
        string searchOperator,
        string search)
    {
        var normalizedField = field.ToUpperInvariant();
        var normalizedOperator = searchOperator.ToUpperInvariant();
        string[] properties = normalizedField switch
        {
            "NAMEAR" => [nameof(BranchItem.NameAr)],
            "NAMEEN" => [nameof(BranchItem.NameEn)],
            "CODE" => [nameof(BranchItem.Code)],
            _ => [nameof(BranchItem.Code), nameof(BranchItem.NameEn), nameof(BranchItem.NameAr)]
        };

        var parameter = Expression.Parameter(typeof(BranchItem), "branch");
        var searchValue = Expression.Constant(search);
        var negative = normalizedOperator is "DOESNOTCONTAIN" or "DOESNOTEQUAL";
        Expression? predicate = null;

        foreach (var propertyName in properties)
        {
            var property = Expression.Property(parameter, propertyName);
            var value = Expression.Coalesce(property, Expression.Constant(string.Empty));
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
        return query.Where(Expression.Lambda<Func<BranchItem, bool>>(predicate, parameter));
    }

    private static bool IsDomainValidation(Exception exception) =>
        exception is DomainRuleException or ArgumentException;

    private static Error Validation(Exception exception) => new(
        exception is DomainRuleException domain ? domain.Code : "Branches.InvalidValue",
        exception.Message,
        ErrorType.Validation);

    private sealed class BulkCreateFailureException(Error error) : Exception(error.Description)
    {
        public Error Error { get; } = error;
    }
}
