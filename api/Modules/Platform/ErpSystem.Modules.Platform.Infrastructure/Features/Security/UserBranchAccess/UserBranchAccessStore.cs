using System.Text.Json;
using ErpSystem.BuildingBlocks.Context;
using ErpSystem.BuildingBlocks.Context.Authentication;
using ErpSystem.Modules.Platform.Application.Features.Security.Authorization.Abstractions;
using ErpSystem.Modules.Platform.Application.Features.Security.UserBranchAccess;
using ErpSystem.Modules.Platform.Domain.Platform.SecurityAudits.Entities;
using ErpSystem.Modules.Platform.Domain.Platform.SecurityAudits.Enums;
using ErpSystem.Modules.Platform.Domain.Security.Users.Entities;
using ErpSystem.Modules.Platform.Infrastructure.Features.Security.Authentication.Services;
using Microsoft.EntityFrameworkCore;

namespace ErpSystem.Modules.Platform.Infrastructure.Features.Security.UserBranchAccess;

public sealed class UserBranchAccessStore(
    PlatformDbContext db,
    ICurrentActor actor,
    AuthCompanyAccessService companyAccess,
    IRoleLockResourceFactory locks,
    IUserBranchScopeResolver scopeResolver,
    TimeProvider timeProvider,
    UserBranchAccessErrors errors) : IUserBranchAccessStore
{
    public async Task<UserBranchAccessResponse?> GetAsync(
        string userId,
        string tenantId,
        int companyId,
        CancellationToken cancellationToken = default)
    {
        if (!MatchesActor(tenantId, companyId) ||
            !await TargetExistsAsync(userId, tenantId, companyId, cancellationToken))
        {
            return null;
        }

        var userName = await db.Users.AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => user.UserName ?? user.Id)
            .SingleAsync(cancellationToken);

        var companyName = await db.Companies.IgnoreQueryFilters().AsNoTracking()
            .Where(company => company.TenantId == tenantId && company.Id == companyId)
            .Select(company => company.NameEn)
            .SingleAsync(cancellationToken);

        var record = await db.UserBranchAccesses.IgnoreQueryFilters().AsNoTracking()
            .Include(item => item.Branches)
            .SingleOrDefaultAsync(
                item => item.TenantId == tenantId && item.CompanyId == companyId && item.UserId == userId,
                cancellationToken);

        var branches = await db.Branches.IgnoreQueryFilters().AsNoTracking()
            .Where(branch => branch.TenantId == tenantId && branch.CompanyId == companyId && !branch.IsDeleted)
            .OrderBy(branch => branch.NameEn)
            .ThenBy(branch => branch.Id)
            .Select(branch => new UserBranchAccessBranchItem(
                branch.Id,
                branch.BranchCode,
                branch.NameEn,
                branch.NameAr,
                branch.IsActive))
            .ToArrayAsync(cancellationToken);

        var selectedIds = record is null || record.Mode == UserBranchAccessMode.AllBranches
            ? []
            : record.Branches.Select(item => item.BranchId).Order().ToArray();

        return new UserBranchAccessResponse(
            userId,
            userName,
            companyId,
            companyName,
            (record?.Mode ?? UserBranchAccessMode.AllBranches).ToString(),
            selectedIds,
            record?.Revision ?? 0,
            branches);
    }

    public async Task<Result<UserBranchAccessMutation>> ReplaceAsync(
        string userId,
        string tenantId,
        int companyId,
        ReplaceUserBranchAccessRequest request,
        CancellationToken cancellationToken = default)
    {
        if (!MatchesActor(tenantId, companyId))
            return Result.Failure<UserBranchAccessMutation>(errors.NotFound);

        if (!Enum.TryParse<UserBranchAccessMode>(request.Mode, ignoreCase: false, out var mode))
            return Result.Failure<UserBranchAccessMutation>(errors.Invalid);

        try
        {
            var result = await db.ExecuteAtomicallyAsync(
                [locks.Create(tenantId, "user-branch-access:" + userId)],
                async token =>
                {
                    if (!await TargetExistsAsync(userId, tenantId, companyId, token))
                        return Result.Failure<UserBranchAccessMutation>(errors.NotFound);

                    var record = await db.UserBranchAccesses.IgnoreQueryFilters()
                        .Include(item => item.Branches)
                        .SingleOrDefaultAsync(
                            item => item.TenantId == tenantId && item.CompanyId == companyId && item.UserId == userId,
                            token);

                    if ((record?.Revision ?? 0) != request.ExpectedRevision)
                        return Result.Failure<UserBranchAccessMutation>(errors.Conflict);

                    var normalizedBranchIds = mode == UserBranchAccessMode.AllBranches
                        ? []
                        : request.BranchIds.Distinct().Order().ToArray();

                    if (mode == UserBranchAccessMode.SelectedBranches)
                    {
                        if (normalizedBranchIds.Length == 0 || normalizedBranchIds.Any(id => id <= 0))
                            return Result.Failure<UserBranchAccessMutation>(errors.Invalid);

                        var validCount = await db.Branches.IgnoreQueryFilters().AsNoTracking()
                            .CountAsync(
                                branch => branch.TenantId == tenantId &&
                                          branch.CompanyId == companyId &&
                                          !branch.IsDeleted &&
                                          branch.IsActive &&
                                          normalizedBranchIds.Contains(branch.Id),
                                token);

                        if (validCount != normalizedBranchIds.Length)
                            return Result.Failure<UserBranchAccessMutation>(errors.Invalid);
                    }

                    var previousMode = (record?.Mode ?? UserBranchAccessMode.AllBranches).ToString();
                    var previousBranches = record is null
                        ? []
                        : record.Branches.Select(item => item.BranchId).Order().ToArray();

                    if (record is null && mode == UserBranchAccessMode.AllBranches)
                        return Result.Success(new UserBranchAccessMutation(false, 0));

                    if (record is null)
                    {
                        record = new Domain.Security.Users.Entities.UserBranchAccess(tenantId, companyId, userId);
                        db.UserBranchAccesses.Add(record);
                    }

                    var changed = record.Replace(mode, normalizedBranchIds, request.ExpectedRevision);
                    if (!changed)
                        return Result.Success(new UserBranchAccessMutation(false, record.Revision));

                    var now = timeProvider.GetUtcNow().UtcDateTime;
                    db.SecurityAuditEvents.Add(new SecurityAuditEvent(
                        Guid.NewGuid(),
                        "UserBranchAccessUpdated",
                        "PlatformApplicationUser",
                        SecurityAuditOutcome.Succeeded,
                        now,
                        tenantId,
                        companyId,
                        actor.UserId,
                        userId,
                        null,
                        null,
                        null,
                        actor.CorrelationId,
                        JsonSerializer.Serialize(new
                        {
                            PreviousMode = previousMode,
                            PreviousBranchIds = previousBranches,
                            CurrentMode = mode.ToString(),
                            CurrentBranchIds = normalizedBranchIds,
                            record.Revision
                        })));

                    await db.SaveChangesAsync(token);
                    return Result.Success(new UserBranchAccessMutation(true, record.Revision));
                },
                cancellationToken);

            if (result.IsSuccess)
                scopeResolver.Invalidate(tenantId, companyId, userId);

            return result;
        }
        catch (DbUpdateConcurrencyException)
        {
            db.ChangeTracker.Clear();
            return Result.Failure<UserBranchAccessMutation>(errors.Conflict);
        }
        catch (InvalidOperationException)
        {
            db.ChangeTracker.Clear();
            return Result.Failure<UserBranchAccessMutation>(errors.Conflict);
        }
        catch (ArgumentException)
        {
            db.ChangeTracker.Clear();
            return Result.Failure<UserBranchAccessMutation>(errors.Invalid);
        }
    }

    private bool MatchesActor(string tenantId, int companyId) =>
        !string.IsNullOrWhiteSpace(actor.UserId) &&
        companyId > 0 &&
        actor.CompanyId == companyId &&
        string.Equals(actor.TenantId, tenantId, StringComparison.Ordinal);

    private async Task<bool> TargetExistsAsync(
        string userId,
        string tenantId,
        int companyId,
        CancellationToken token) =>
        await db.Users.AsNoTracking()
            .AnyAsync(user => user.Id == userId && !user.IsDisabled && user.ArchivedOn == null, token) &&
        await db.UserTenantAccesses.AsNoTracking()
            .AnyAsync(access => access.UserId == userId, token) &&
        await db.UserCompanyAccesses.AsNoTracking()
            .AnyAsync(access => access.UserId == userId, token) &&
        await db.Companies.AsNoTracking()
            .AnyAsync(company => company.Id == companyId && company.IsActive, token) &&
        await companyAccess.IsUserWithinActorCompanyScopeAsync(userId, tenantId, token);
}
