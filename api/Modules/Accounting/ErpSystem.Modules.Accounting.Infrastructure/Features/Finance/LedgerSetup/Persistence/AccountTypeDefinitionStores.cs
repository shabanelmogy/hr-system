using System.Linq.Expressions;
using ErpSystem.BuildingBlocks.Application.Common.Paginations;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Queries;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

namespace ErpSystem.Modules.Accounting.Infrastructure.Features.Finance.LedgerSetup.Persistence;

public sealed class AccountTypeDefinitionReadStore(AccountingDbContext context) : IAccountTypeDefinitionReadStore
{
    public async Task<PageResponse<AccountTypeDefinitionResponse>> GetPageAsync(GetAccountTypeDefinitionsQuery criteria, CancellationToken cancellationToken)
    {
        var query = context.AccountTypeDefinitions.AsNoTracking();
        query = criteria.RecordStatus.ToUpperInvariant() switch
        {
            "ARCHIVED" => query.Where(item => item.IsDeleted),
            "ALL" => query,
            _ => query.Where(item => !item.IsDeleted)
        };

        if (!string.IsNullOrWhiteSpace(criteria.Search))
            query = ApplySearch(query, criteria.SearchField, criteria.SearchOperator, criteria.Search.Trim().ToUpperInvariant());

        query = ApplyOrdering(query, criteria.SortBy, criteria.SortDirection);
        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .Skip((criteria.PageNumber - 1) * criteria.PageSize)
            .Take(criteria.PageSize)
            .Select(item => new AccountTypeDefinitionResponse(
                item.Id,
                item.Code,
                item.NameEn,
                item.NameAr,
                item.NatureCode,
                item.IsSystem,
                item.CreatedOn,
                item.UpdatedOn,
                item.IsDeleted,
                Convert.ToBase64String(item.RowVersion)))
            .ToListAsync(cancellationToken);
        var page = new PagedList<AccountTypeDefinitionResponse>(items, totalCount, criteria.PageNumber, criteria.PageSize, PaginationRequest.MaxClientPageSize);
        return new PageResponse<AccountTypeDefinitionResponse>(page, page.MetaData);
    }

    public Task<AccountTypeDefinitionResponse?> GetByIdAsync(int id, CancellationToken cancellationToken) =>
        context.AccountTypeDefinitions.AsNoTracking()
            .Where(item => item.Id == id)
            .Select(item => new AccountTypeDefinitionResponse(
                item.Id,
                item.Code,
                item.NameEn,
                item.NameAr,
                item.NatureCode,
                item.IsSystem,
                item.CreatedOn,
                item.UpdatedOn,
                item.IsDeleted,
                Convert.ToBase64String(item.RowVersion)))
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<AccountTypeDefinitionLookupResponse>> GetLookupAsync(CancellationToken cancellationToken) =>
        await context.AccountTypeDefinitions.AsNoTracking()
            .Where(item => !item.IsDeleted)
            .OrderBy(item => item.Code)
            .ThenBy(item => item.Id)
            .Select(item => new AccountTypeDefinitionLookupResponse(item.Id, item.Code, item.NameEn, item.NameAr, item.NatureCode, item.IsSystem))
            .ToListAsync(cancellationToken);

    private static IQueryable<AccountTypeDefinition> ApplyOrdering(IQueryable<AccountTypeDefinition> query, string sortBy, string sortDirection)
    {
        var descending = sortDirection.Equals("desc", StringComparison.OrdinalIgnoreCase);
        return (sortBy.ToUpperInvariant(), descending) switch
        {
            ("CODE", true) => query.OrderByDescending(item => item.Code).ThenByDescending(item => item.Id),
            ("NAMEAR", false) => query.OrderBy(item => item.NameAr).ThenBy(item => item.Id),
            ("NAMEAR", true) => query.OrderByDescending(item => item.NameAr).ThenByDescending(item => item.Id),
            ("NAMEEN", false) => query.OrderBy(item => item.NameEn).ThenBy(item => item.Id),
            ("NAMEEN", true) => query.OrderByDescending(item => item.NameEn).ThenByDescending(item => item.Id),
            ("NATURECODE", false) => query.OrderBy(item => item.NatureCode).ThenBy(item => item.Id),
            ("NATURECODE", true) => query.OrderByDescending(item => item.NatureCode).ThenByDescending(item => item.Id),
            ("CREATEDON", false) => query.OrderBy(item => item.CreatedOn).ThenBy(item => item.Id),
            ("CREATEDON", true) => query.OrderByDescending(item => item.CreatedOn).ThenByDescending(item => item.Id),
            _ => query.OrderBy(item => item.Code).ThenBy(item => item.Id)
        };
    }

    private static IQueryable<AccountTypeDefinition> ApplySearch(IQueryable<AccountTypeDefinition> query, string field, string searchOperator, string search)
    {
        var parameter = Expression.Parameter(typeof(AccountTypeDefinition), "definition");
        string[] propertyNames = field.ToUpperInvariant() switch
        {
            "CODE" => [nameof(AccountTypeDefinition.Code)],
            "NAMEAR" => [nameof(AccountTypeDefinition.NameAr)],
            "NAMEEN" => [nameof(AccountTypeDefinition.NameEn)],
            "NATURECODE" => [nameof(AccountTypeDefinition.NatureCode)],
            _ => [nameof(AccountTypeDefinition.Code), nameof(AccountTypeDefinition.NameAr), nameof(AccountTypeDefinition.NameEn), nameof(AccountTypeDefinition.NatureCode)]
        };
        var operation = searchOperator.ToUpperInvariant();
        var negative = operation is "DOESNOTCONTAIN" or "DOESNOTEQUAL";
        Expression? predicate = null;
        foreach (var propertyName in propertyNames)
        {
            var property = Expression.Property(parameter, propertyName);
            var normalized = Expression.Call(property, nameof(string.ToUpper), Type.EmptyTypes);
            var target = Expression.Constant(search);
            Expression comparison = operation switch
            {
                "EQUALS" or "DOESNOTEQUAL" => Expression.Equal(normalized, target),
                "STARTSWITH" => Expression.Call(normalized, nameof(string.StartsWith), Type.EmptyTypes, target),
                "ENDSWITH" => Expression.Call(normalized, nameof(string.EndsWith), Type.EmptyTypes, target),
                _ => Expression.Call(normalized, nameof(string.Contains), Type.EmptyTypes, target)
            };
            if (negative) comparison = Expression.Not(comparison);
            predicate = predicate is null ? comparison : negative ? Expression.AndAlso(predicate, comparison) : Expression.OrElse(predicate, comparison);
        }
        return query.Where(Expression.Lambda<Func<AccountTypeDefinition, bool>>(predicate!, parameter));
    }
}

public sealed class AccountTypeDefinitionWriteStore(AccountingDbContext context) : IAccountTypeDefinitionWriteStore
{
    public void Add(AccountTypeDefinition definition) => context.AccountTypeDefinitions.Add(definition);

    public Task<AccountTypeDefinition?> GetForUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.AccountTypeDefinitions.FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

    public Task<bool> CodeExistsAsync(string code, int? excludedId, CancellationToken cancellationToken) =>
        context.AccountTypeDefinitions.AnyAsync(item => (!excludedId.HasValue || item.Id != excludedId.Value) && item.Code == code, cancellationToken);

    public Task<bool> IsReferencedAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(false);

    public void ApplyOriginalRowVersion(AccountTypeDefinition definition, byte[] rowVersion) =>
        context.Entry(definition).Property(item => item.RowVersion).OriginalValue = rowVersion;
}
