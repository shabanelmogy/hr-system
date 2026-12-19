using ErpSystem.BuildingBlocks.Application.Common.Realtime;
using ErpSystem.Modules.Platform.Application.Modules;

namespace ErpSystem.Modules.Platform.Infrastructure.Realtime;

public sealed class SignalRRealtimeEntityPublisher(
    IHubContext<GeneralHub, IGeneralHubClient> hubContext,
    TimeProvider timeProvider,
    IModuleCatalogPolicy moduleCatalog) : IRealtimeEntityPublisher
{
    public Task PublishAsync(
        RealtimeChangeRequest request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        cancellationToken.ThrowIfCancellationRequested();

        var knownPermissions = moduleCatalog.GetKnownPermissions();
        var change = new RealtimeEntityChanged(
            request.EventId,
            timeProvider.GetUtcNow().UtcDateTime,
            Required(request.Resource, nameof(request.Resource)),
            Required(request.Action, nameof(request.Action)),
            request.EntityId);

        if (request.Audience.Kind == RealtimeAudienceKind.BranchPermission)
        {
            var tenantId = Required(request.Audience.TenantId, nameof(request.Audience.TenantId));
            var companyId = PositiveCompanyId(request.Audience.CompanyId);
            var branchId = PositiveBranchId(request.Audience.BranchId);
            var permission = KnownPermission(request.Audience.Permission, knownPermissions);
            return hubContext.Clients.Groups(
                GeneralHubGroups.ForAllBranchesPermission(tenantId, companyId, permission),
                GeneralHubGroups.ForBranchPermission(tenantId, companyId, branchId, permission))
                .ReceiveEntityChanged(change);
        }

        var group = ResolveGroup(request.Audience, knownPermissions);
        return hubContext.Clients.Group(group).ReceiveEntityChanged(change);
    }

    internal static string ResolveGroup(
        RealtimeAudience audience,
        IReadOnlySet<string> knownPermissions)
    {
        ArgumentNullException.ThrowIfNull(audience);
        ArgumentNullException.ThrowIfNull(knownPermissions);

        return audience.Kind switch
        {
            RealtimeAudienceKind.Permission =>
                GeneralHubGroups.ForPermission(KnownPermission(audience.Permission, knownPermissions)),
            RealtimeAudienceKind.TenantPermission =>
                GeneralHubGroups.ForTenantPermission(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    KnownPermission(audience.Permission, knownPermissions)),
            RealtimeAudienceKind.Company =>
                GeneralHubGroups.ForCompany(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    PositiveCompanyId(audience.CompanyId)),
            RealtimeAudienceKind.CompanyPermission =>
                GeneralHubGroups.ForCompanyPermission(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    PositiveCompanyId(audience.CompanyId),
                    KnownPermission(audience.Permission, knownPermissions)),
            RealtimeAudienceKind.UserCompany =>
                GeneralHubGroups.ForUserCompany(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    PositiveCompanyId(audience.CompanyId),
                    Required(audience.UserId, nameof(audience.UserId))),
            RealtimeAudienceKind.Role =>
                GeneralHubGroups.ForRole(Required(audience.Role, nameof(audience.Role))),
            RealtimeAudienceKind.TenantRole =>
                GeneralHubGroups.ForTenantRole(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    Required(audience.RoleId, nameof(audience.RoleId))),
            RealtimeAudienceKind.Tenant =>
                GeneralHubGroups.ForTenant(Required(audience.TenantId, nameof(audience.TenantId))),
            RealtimeAudienceKind.BranchPermission =>
                GeneralHubGroups.ForBranchPermission(
                    Required(audience.TenantId, nameof(audience.TenantId)),
                    PositiveCompanyId(audience.CompanyId),
                    PositiveBranchId(audience.BranchId),
                    KnownPermission(audience.Permission, knownPermissions)),
            _ => throw new ArgumentOutOfRangeException(
                nameof(audience), audience.Kind, "Unsupported realtime audience kind.")
        };
    }

    private static string KnownPermission(string? permission, IReadOnlySet<string> knownPermissions)
    {
        var value = Required(permission, nameof(permission));
        return knownPermissions.Contains(value)
            ? value
            : throw new ArgumentException("The realtime audience permission is not recognized.", nameof(permission));
    }

    private static string Required(string? value, string parameterName) =>
        string.IsNullOrWhiteSpace(value)
            ? throw new ArgumentException("A non-empty value is required.", parameterName)
            : value.Trim();

    private static int PositiveCompanyId(int? companyId) =>
        companyId is > 0
            ? companyId.Value
            : throw new ArgumentOutOfRangeException(nameof(companyId), "Company ID must be positive.");

    private static int PositiveBranchId(int? branchId) =>
        branchId is > 0
            ? branchId.Value
            : throw new ArgumentOutOfRangeException(nameof(branchId), "Branch ID must be positive.");
}
