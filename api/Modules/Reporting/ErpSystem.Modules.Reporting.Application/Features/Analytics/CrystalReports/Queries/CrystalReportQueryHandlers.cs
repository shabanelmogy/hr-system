using ErpSystem.BuildingBlocks.Application.Abstractions.Messaging;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Abstractions;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Contracts;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Errors;
using ErpSystem.Modules.Reporting.Domain.Analytics.CrystalReports.Entities;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Validation;

namespace ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Queries;

public sealed class GetPublishedCrystalReportsQueryHandler(
    ICrystalReportStore store,
    ICurrentPermissionChecker permissions)
    : IQueryHandler<GetPublishedCrystalReportsQuery, IReadOnlyList<CrystalReportListItemResponse>>
{
    public async Task<IReadOnlyList<CrystalReportListItemResponse>> Handle(
        GetPublishedCrystalReportsQuery request, CancellationToken cancellationToken)
    {
        var bypass = permissions.HasPermission(ReportingPermissions.ViewCrystalReportAccess);
        var reports = await store.ListPublishedAsync(
            request.EntityKey, request.Search, CrystalReportRight.Run, bypass, cancellationToken);
        var downloadable = (await store.ListPublishedAsync(
            request.EntityKey, request.Search, CrystalReportRight.Download, bypass, cancellationToken))
            .Select(report => report.Id)
            .ToHashSet();
        var uploadable = (await store.ListPublishedAsync(
            request.EntityKey, request.Search, CrystalReportRight.Upload, bypass, cancellationToken))
            .Select(report => report.Id)
            .ToHashSet();
        return reports
            .Select(report => report with
            {
                CanDownloadSource = downloadable.Contains(report.Id),
                CanUploadVersion = uploadable.Contains(report.Id)
            })
            .ToArray();
    }
}

public sealed class GetSupportedCrystalReportEntitiesQueryHandler(
    IManagedCrystalReportContractSource contracts, GlobalCrystalReportConsumerPolicy? policy = null)
    : IQueryHandler<GetSupportedCrystalReportEntitiesQuery,
        IReadOnlyList<SupportedCrystalReportEntityResponse>>
{
    public Task<IReadOnlyList<SupportedCrystalReportEntityResponse>> Handle(
        GetSupportedCrystalReportEntitiesQuery request,
        CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<SupportedCrystalReportEntityResponse>>(
            contracts.EntityDescriptors
                .Where(entity => entity.EntityKey != "system-error-logs" || policy?.Allows(entity.EntityKey) == true)
                .OrderBy(entity => entity.EntityKey, StringComparer.Ordinal)
                .Select(entity => new SupportedCrystalReportEntityResponse(
                    entity.EntityKey,
                    entity.Scope,
                    entity.Filters,
                    contracts.SchemaVersion,
                    contracts.GetFingerprint(entity.EntityKey)))
                .ToArray());
}

public sealed class GetGlobalCrystalReportsQueryHandler(
    IGlobalCrystalReportStore managedStore,
    IManagedCrystalReportContractSource contracts,
    IGlobalCrystalReportIdentity identities,
    CrystalReportErrors errors, GlobalCrystalReportConsumerPolicy consumerPolicy,
    IGlobalCrystalReportConsumptionStore consumers)
    : IQueryHandler<GetGlobalCrystalReportsQuery,
        Result<IReadOnlyList<GlobalCrystalReportListItemResponse>>>
{
    public async Task<Result<IReadOnlyList<GlobalCrystalReportListItemResponse>>> Handle(
        GetGlobalCrystalReportsQuery request,
        CancellationToken cancellationToken)
    {
        var entityKey = GlobalCrystalReportScope.Normalize(request.EntityKey);
        if (!GlobalCrystalReportScope.Contains(entityKey))
            return Result.Failure<IReadOnlyList<GlobalCrystalReportListItemResponse>>(
                errors.CrystalReportRenderUnsupported);

        if (!consumerPolicy.Allows(entityKey))
            return Result.Failure<IReadOnlyList<GlobalCrystalReportListItemResponse>>(errors.GlobalCrystalReportForbidden);
        var managed = consumerPolicy.PlatformReader ? await managedStore.CatalogAsync(entityKey, cancellationToken)
            : await consumers.CatalogAsync(entityKey, CrystalReportRight.Run, cancellationToken);
        var downloadable = consumerPolicy.Allows(entityKey, download: true)
            ? (consumerPolicy.PlatformReader ? managed : await consumers.CatalogAsync(entityKey, CrystalReportRight.Download, cancellationToken))
                .Select(item => item.ReportId).ToHashSet()
            : [];
        var managedReports = managed.Where(item => item.PublishedVersion?.IsValidFor(contracts, entityKey) == true)
            .Select(item =>
            {
                var version = item.PublishedVersion!;
                return new GlobalCrystalReportListItemResponse(identities.SourceId(item.ReportId),
                    item.EntityKey, item.ReportKey, item.DisplayName, version.SummaryTitle, version.SummarySubject,
                    item.Description, version.VersionNumber, true, false,
                    identities.Token(version.Id, contracts.GetFingerprint(entityKey), version.Sha256), item.UpdatedOn)
                    { CanDownloadSource = downloadable.Contains(item.ReportId) };
            });
        return Result.Success<IReadOnlyList<GlobalCrystalReportListItemResponse>>(
            managedReports.OrderBy(item => item.DisplayName, StringComparer.OrdinalIgnoreCase)
                .ThenBy(item => item.ReportKey, StringComparer.OrdinalIgnoreCase).ToArray());
    }
}

public sealed class RenderGlobalCrystalReportQueryHandler(
    ICrystalReportDataSource dataSource,
    ICrystalReportRenderer renderer,
    IGlobalCrystalReportStore managedStore,
    ICrystalReportFileStorage storage,
    IManagedCrystalReportContractSource contracts,
    IGlobalCrystalReportIdentity identities,
    CrystalReportErrors errors, GlobalCrystalReportConsumerPolicy consumerPolicy,
    IGlobalCrystalReportConsumptionStore consumers, IGlobalCrystalReportViewSource? views = null)
    : IQueryHandler<RenderGlobalCrystalReportQuery, Result<CrystalReportDownload>>
{
    public async Task<Result<CrystalReportDownload>> Handle(
        RenderGlobalCrystalReportQuery request,
        CancellationToken cancellationToken)
    {
        var entityKey = GlobalCrystalReportScope.Normalize(request.EntityKey);
        if (!GlobalCrystalReportScope.Contains(entityKey))
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportRenderUnsupported);

        if (!consumerPolicy.Allows(entityKey)) return Result.Failure<CrystalReportDownload>(errors.GlobalCrystalReportForbidden);
        var managed = consumerPolicy.PlatformReader ? await managedStore.CatalogAsync(entityKey, cancellationToken)
            : await consumers.CatalogAsync(entityKey, CrystalReportRight.Run, cancellationToken);
        var template = managed.FirstOrDefault(item => identities.SourceId(item.ReportId) == request.SourceId);
        if (template is not null)
            return await RenderManagedAsync(template, request, cancellationToken);
        return Result.Failure<CrystalReportDownload>(errors.CrystalReportNotFound);
    }

    private async Task<Result<CrystalReportDownload>> RenderManagedAsync(GlobalCrystalManagedCatalogEntry template,
        RenderGlobalCrystalReportQuery request, CancellationToken cancellationToken)
    {
        var version = template.PublishedVersion;
        if (version is null || !version.IsValidFor(contracts, template.EntityKey) ||
            request.ExpectedSha256 != identities.Token(version.Id, contracts.GetFingerprint(template.EntityKey), version.Sha256))
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportDeploymentSourceChanged);
        await using var source = await storage.OpenVerifiedReadAsync(version.StorageKey, version.Size, version.Sha256, cancellationToken);
        if (source is null) return Result.Failure<CrystalReportDownload>(errors.CrystalReportSourceUnavailable);
        var filters = request.Filters ?? new Dictionary<string, string?>();
        var data = template.ViewName is null
            ? await dataSource.BuildAsync(template.EntityKey, filters, cancellationToken)
            : views is null || template.ViewFingerprint is null
                ? new CrystalReportDataBuildResult(null, CrystalReportDataFailure.Unsupported)
                : await views.BuildAsync(template.EntityKey, template.ViewName, template.ViewFingerprint, filters, cancellationToken);
        if (!data.IsSuccess) return Result.Failure<CrystalReportDownload>(data.Failure == CrystalReportDataFailure.TooLarge
            ? errors.CrystalReportDataTooLarge : template.ViewName is null ? errors.CrystalReportRenderUnsupported : errors.CrystalReportInvalidView);
        var result = await renderer.RenderAsync(new CrystalReportRuntimeRequest(template.EntityKey,
            template.ReportKey, version.OriginalFileName, version.Size, source, request.Language, data.Data!.Xml,
            template.ColorTheme, request.Palette), cancellationToken);
        return result.IsSuccess ? Result.Success(result.Report!) : Result.Failure<CrystalReportDownload>(result.Failure switch
        {
            CrystalReportRenderFailure.SourceRejected => errors.CrystalReportSourceRejected,
            CrystalReportRenderFailure.SchemaMismatch => errors.CrystalReportSchemaMismatch,
            CrystalReportRenderFailure.ParameterMismatch => errors.CrystalReportParameterMismatch,
            CrystalReportRenderFailure.InvalidReport => errors.CrystalReportInvalidFile,
            CrystalReportRenderFailure.UnsupportedEntity => errors.CrystalReportRenderUnsupported,
            _ => errors.CrystalReportRuntimeUnavailable
        });
    }
}

internal static class GlobalCrystalReportScope
{
    private static readonly HashSet<string> EntityKeys = new(StringComparer.Ordinal)
    {
        "countries",
        "states",
        "districts",
        "system-error-logs"
    };

    internal static string Normalize(string entityKey) => entityKey.Trim().ToLowerInvariant();

    internal static bool Contains(string entityKey) => EntityKeys.Contains(entityKey);
}

public sealed class GetCrystalReportsManagementQueryHandler(ICrystalReportStore store)
    : IQueryHandler<GetCrystalReportsManagementQuery, CrystalReportPageResponse>
{
    public Task<CrystalReportPageResponse> Handle(
        GetCrystalReportsManagementQuery request, CancellationToken cancellationToken) =>
        store.ListManagementAsync(
            request.EntityKey, request.Search, request.Status,
            request.Page, request.PageSize, cancellationToken);
}

public sealed class GetCrystalReportDetailQueryHandler(
    ICrystalReportStore store,
    CrystalReportErrors errors)
    : IQueryHandler<GetCrystalReportDetailQuery, Result<CrystalReportDetailResponse>>
{
    public async Task<Result<CrystalReportDetailResponse>> Handle(
        GetCrystalReportDetailQuery request, CancellationToken cancellationToken)
    {
        var detail = await store.GetDetailAsync(
            request.ReportId, true, null, true, cancellationToken);
        return detail is null
            ? Result.Failure<CrystalReportDetailResponse>(errors.CrystalReportNotFound)
            : Result.Success(detail);
    }
}

public sealed class GetCrystalReportVersionsQueryHandler(
    ICrystalReportStore store,
    CrystalReportErrors errors)
    : IQueryHandler<GetCrystalReportVersionsQuery, Result<IReadOnlyList<CrystalReportVersionResponse>>>
{
    public async Task<Result<IReadOnlyList<CrystalReportVersionResponse>>> Handle(
        GetCrystalReportVersionsQuery request, CancellationToken cancellationToken)
    {
        var detail = await store.GetDetailAsync(request.ReportId, true, null, true, cancellationToken);
        return detail is null
            ? Result.Failure<IReadOnlyList<CrystalReportVersionResponse>>(errors.CrystalReportNotFound)
            : Result.Success(detail.Versions);
    }
}

public sealed class GetCrystalReportGrantsQueryHandler(
    ICrystalReportStore store,
    CrystalReportErrors errors)
    : IQueryHandler<GetCrystalReportGrantsQuery, Result<IReadOnlyList<CrystalReportRoleGrantResponse>>>
{
    public async Task<Result<IReadOnlyList<CrystalReportRoleGrantResponse>>> Handle(
        GetCrystalReportGrantsQuery request, CancellationToken cancellationToken)
    {
        var detail = await store.GetDetailAsync(request.ReportId, true, null, true, cancellationToken);
        return detail is null
            ? Result.Failure<IReadOnlyList<CrystalReportRoleGrantResponse>>(errors.CrystalReportNotFound)
            : Result.Success(detail.Access);
    }
}

public sealed class GetCrystalReportGrantRoleOptionsQueryHandler(ICrystalReportStore store)
    : IQueryHandler<GetCrystalReportGrantRoleOptionsQuery, IReadOnlyList<CrystalReportRoleOptionResponse>>
{
    public Task<IReadOnlyList<CrystalReportRoleOptionResponse>> Handle(
        GetCrystalReportGrantRoleOptionsQuery request,
        CancellationToken cancellationToken) =>
        store.GetGrantRoleOptionsAsync(cancellationToken);
}

public sealed class DownloadCrystalReportQueryHandler(
    ICrystalReportStore store,
    ICrystalReportFileStorage fileStorage,
    ICurrentPermissionChecker permissions,
    CrystalReportErrors errors)
    : IQueryHandler<DownloadCrystalReportQuery, Result<CrystalReportDownload>>
{
    public async Task<Result<CrystalReportDownload>> Handle(
        DownloadCrystalReportQuery request, CancellationToken cancellationToken)
    {
        var bypass = permissions.HasPermission(ReportingPermissions.ViewCrystalReportAccess);
        if (!bypass && !await store.HasRightAsync(
                request.ReportId, CrystalReportRight.Download, cancellationToken))
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportNotFound);

        var version = await store.GetDownloadVersionAsync(
            request.ReportId, request.VersionId, cancellationToken);
        if (version is null)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportNotFound);

        var stream = await fileStorage.OpenVerifiedReadAsync(
            version.StorageKey,
            version.Size,
            version.Sha256,
            cancellationToken);
        if (stream is null)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportSourceUnavailable);

        return Result.Success(new CrystalReportDownload(
            stream, version.OriginalFileName, "application/octet-stream", version.Size));
    }
}

public sealed class RenderCrystalReportQueryHandler(
    ICrystalReportStore store,
    ICrystalReportFileStorage fileStorage,
    ICrystalReportDataSource dataSource,
    ICrystalReportRenderer renderer,
    ICurrentPermissionChecker permissions,
    IManagedCrystalReportContractSource contracts,
    CrystalReportErrors errors)
    : IQueryHandler<RenderCrystalReportQuery, Result<CrystalReportDownload>>
{
    public async Task<Result<CrystalReportDownload>> Handle(
        RenderCrystalReportQuery request, CancellationToken cancellationToken)
    {
        var bypass = permissions.HasPermission(ReportingPermissions.ViewCrystalReportAccess);
        var report = await store.GetDetailAsync(
            request.ReportId, false, CrystalReportRight.Run, bypass, cancellationToken);
        if (report is null || !report.IsPublished)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportNotFound);

        var version = await store.GetDownloadVersionAsync(
            request.ReportId, null, cancellationToken);
        if (version is null)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportNotFound);
        if (version.ValidationStatus != CrystalReportValidationStatus.Valid)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportVersionNotValidated);
        if (!version.IsValidFor(contracts, report.EntityKey))
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportContractStale);

        await using var source = await fileStorage.OpenVerifiedReadAsync(
            version.StorageKey,
            version.Size,
            version.Sha256,
            cancellationToken);
        if (source is null)
            return Result.Failure<CrystalReportDownload>(errors.CrystalReportSourceUnavailable);

        var filters = request.Filters ?? new Dictionary<string, string?>();
        var dataResult = await dataSource.BuildAsync(
            report.EntityKey, filters, cancellationToken);
        if (!dataResult.IsSuccess)
            return Result.Failure<CrystalReportDownload>(
                dataResult.Failure == CrystalReportDataFailure.TooLarge
                    ? errors.CrystalReportDataTooLarge
                    : errors.CrystalReportRenderUnsupported);
        var data = dataResult.Data!;

        var rendered = await renderer.RenderAsync(new CrystalReportRuntimeRequest(
            report.EntityKey,
            report.ReportKey,
            version.OriginalFileName,
            version.Size,
            source,
            request.Language,
            data.Xml, report.ColorTheme, request.Palette), cancellationToken);

        if (rendered.IsSuccess)
            return Result.Success(rendered.Report!);

        return Result.Failure<CrystalReportDownload>(rendered.Failure switch
        {
            CrystalReportRenderFailure.UnsupportedEntity => errors.CrystalReportRenderUnsupported,
            CrystalReportRenderFailure.InvalidReport => errors.CrystalReportInvalidFile,
            CrystalReportRenderFailure.SourceRejected => errors.CrystalReportSourceRejected,
            CrystalReportRenderFailure.SchemaMismatch => errors.CrystalReportSchemaMismatch,
            CrystalReportRenderFailure.ParameterMismatch => errors.CrystalReportParameterMismatch,
            _ => errors.CrystalReportRuntimeUnavailable
        });
    }
}

public sealed class GetDiscoveredCrystalReportsQueryHandler(
    ICrystalReportDeploymentSource deploymentSource,
    ICrystalReportStore store,
    CrystalReportErrors errors)
    : IQueryHandler<GetDiscoveredCrystalReportsQuery,
        Result<IReadOnlyList<DiscoveredCrystalReportResponse>>>
{
    public async Task<Result<IReadOnlyList<DiscoveredCrystalReportResponse>>> Handle(
        GetDiscoveredCrystalReportsQuery request,
        CancellationToken cancellationToken)
    {
        var discovered = await deploymentSource.ListAsync(request.EntityKey, cancellationToken);
        if (discovered is null)
            return Result.Failure<IReadOnlyList<DiscoveredCrystalReportResponse>>(
                errors.CrystalReportCatalogUnavailable);

        var imported = (await store.ListIdentitiesAsync(cancellationToken))
            .Select(item => Identity(item.EntityKey, item.ReportKey))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var response = discovered
            .OrderBy(item => item.EntityKey, StringComparer.OrdinalIgnoreCase)
            .ThenBy(item => item.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ThenBy(item => item.ReportKey, StringComparer.OrdinalIgnoreCase)
            .Select(item => new DiscoveredCrystalReportResponse(
                item.SourceId,
                item.EntityKey,
                item.ReportKey,
                item.FileName,
                item.DisplayName,
                item.Subject,
                item.Size,
                item.Sha256,
                item.LastModifiedUtc,
                item.IsImportable,
                item.ValidationReason,
                imported.Contains(Identity(item.EntityKey, item.ReportKey))))
            .ToArray();

        return Result.Success<IReadOnlyList<DiscoveredCrystalReportResponse>>(response);
    }

    private static string Identity(string entityKey, string reportKey) =>
        $"{entityKey}\u001f{reportKey}";
}

