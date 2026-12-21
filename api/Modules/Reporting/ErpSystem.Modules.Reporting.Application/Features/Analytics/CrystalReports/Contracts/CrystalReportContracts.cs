using ErpSystem.Modules.Platform.Contracts.Files.Models;

namespace ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Contracts;

public sealed record CrystalReportUploadTargetResponse(CrystalReportDetailResponse? Report, bool CanReplace);

public sealed record CrystalReportListItemResponse(
    Guid Id,
    string EntityKey,
    string ReportKey,
    string DisplayName,
    string? SummaryTitle,
    string? SummarySubject,
    string? Description,
    int? CurrentVersionNumber,
    bool IsPublished,
    bool IsArchived,
    string RowVersion,
    DateTime? UpdatedOn)
{
    public bool CanDownloadSource { get; init; }
    public bool CanUploadVersion { get; init; }
}

public sealed record CrystalReportPageResponse(
    IReadOnlyList<CrystalReportListItemResponse> Items,
    int TotalCount);

public sealed record ManagedCrystalReportEntityDescriptor(
    string EntityKey,
    string Scope,
    IReadOnlyList<string> Filters);

public sealed record SupportedCrystalReportEntityResponse(
    string EntityKey,
    string Scope,
    IReadOnlyList<string> Filters,
    int ContractSchemaVersion,
    string ContractFingerprint);

public sealed record CrystalReportVersionResponse(
    Guid Id,
    int VersionNumber,
    string OriginalFileName,
    long Size,
    string Sha256,
    string? SummaryTitle,
    string? SummarySubject,
    string ValidationStatus,
    string? ValidationReason,
    int? ValidationContractSchemaVersion,
    string? ValidationContractFingerprint,
    bool IsPublished,
    DateTime CreatedOn)
{
    public bool? IsContractCurrent { get; init; }
}

public sealed record CrystalReportRoleGrantResponse(
    string RoleId,
    string RoleName,
    IReadOnlyList<string> Rights);

public sealed record CrystalReportRoleOptionResponse(string Id, string Name);

public sealed record CrystalReportDetailResponse(
    Guid Id,
    string EntityKey,
    string ReportKey,
    string DisplayName,
    string? Description,
    int? CurrentVersionNumber,
    bool IsPublished,
    bool IsArchived,
    string RowVersion,
    DateTime CreatedOn,
    DateTime? UpdatedOn,
    IReadOnlyList<CrystalReportVersionResponse> Versions,
    IReadOnlyList<CrystalReportRoleGrantResponse> Access)
{
    public string ColorTheme { get; init; } = "original";
    public string? ViewName { get; init; }
    public string? ViewFingerprint { get; init; }
}

public sealed record CrystalReportGrantRequest(
    string RoleId,
    IReadOnlyCollection<string> Rights);

public sealed record ReplaceCrystalReportGrantsRequest(
    string RowVersion,
    IReadOnlyCollection<CrystalReportGrantRequest> Grants);

public sealed record SetReportColorThemeRequest(string RowVersion, string ColorTheme);

public sealed record CrystalReportConcurrencyRequest(string RowVersion);

public sealed record CrystalReportDownload(
    Stream Content,
    string FileName,
    string ContentType,
    long Length);

public sealed record CrystalReportRenderRequest(
    string Language,
    IReadOnlyDictionary<string, string?>? Filters,
    string? Palette = null);

/// <summary>
/// Read-only deployment report exposed to platform super administrators for
/// global Reference Data. The source hash is returned as the concurrency token
/// and must be supplied when rendering so a changed RPT is never run silently.
/// </summary>
public sealed record GlobalCrystalReportListItemResponse(
    string Id,
    string EntityKey,
    string ReportKey,
    string DisplayName,
    string? SummaryTitle,
    string? SummarySubject,
    string? Description,
    int? CurrentVersionNumber,
    bool IsPublished,
    bool IsArchived,
    string RowVersion,
    DateTime? UpdatedOn)
{
    public bool CanDownloadSource { get; init; }
}

public sealed record GlobalCrystalReportRenderRequest(
    string EntityKey,
    string ExpectedSha256,
    string Language,
    IReadOnlyDictionary<string, string?>? Filters,
    string? Palette = null);

public sealed record CrystalReportRuntimeRequest(
    string EntityKey,
    string ReportKey,
    string OriginalFileName,
    long Length,
    Stream Content,
    string Language,
    string DataXml,
    string ColorTheme = "original",
    string? Palette = null);

public sealed record CrystalReportDataSet(string Xml);

public enum CrystalReportDataFailure
{
    None = 0,
    Unsupported = 1,
    TooLarge = 2
}

public sealed record CrystalReportDataBuildResult(
    CrystalReportDataSet? Data,
    CrystalReportDataFailure Failure)
{
    public bool IsSuccess => Data is not null && Failure == CrystalReportDataFailure.None;
}

public enum CrystalReportRenderFailure
{
    None,
    UnsupportedEntity,
    InvalidReport,
    RuntimeUnavailable,
    SourceRejected,
    SchemaMismatch,
    ParameterMismatch
}

public sealed record CrystalReportRenderResult(
    CrystalReportDownload? Report,
    CrystalReportRenderFailure Failure)
{
    public bool IsSuccess => Report is not null && Failure == CrystalReportRenderFailure.None;
}

public sealed record StoredCrystalReportFile(
    string StorageKey,
    string OriginalFileName,
    long Size,
    string Sha256,
    string? SummaryTitle,
    string? SummarySubject,
    int ValidationContractSchemaVersion,
    string ValidationContractFingerprint);

public enum CrystalReportFileFailure
{
    None,
    InvalidExtension,
    TooLarge,
    InvalidSignature,
    InspectionUnavailable,
    InspectionRejected,
    UnsupportedEntity,
    SchemaMismatch,
    ParameterMismatch,
    SourceRejected
}

public sealed record StoreCrystalReportFileResult(
    StoredCrystalReportFile? File,
    CrystalReportFileFailure Failure,
    string? FailureReason)
{
    public bool IsSuccess => File is not null && Failure == CrystalReportFileFailure.None;
}

public sealed record CrystalReportInspection(
    bool IsValid,
    string? SummaryTitle,
    string? SummarySubject,
    string? ValidationReason,
    int? ContractSchemaVersion,
    string? ContractFingerprint,
    CrystalReportInspectionFailure Failure);

public enum CrystalReportInspectionFailure
{
    None = 0,
    InvalidReport = 1,
    UnsupportedEntity = 2,
    SchemaMismatch = 3,
    ParameterMismatch = 4,
    SourceRejected = 5
}

public sealed record CrystalReportIdentity(string EntityKey, string ReportKey);

public sealed record DeploymentCrystalReportDescriptor(
    string SourceId,
    string EntityKey,
    string ReportKey,
    string FileName,
    string DisplayName,
    string? Subject,
    long Size,
    string Sha256,
    DateTime LastModifiedUtc,
    bool IsImportable,
    string? ValidationReason);

public enum CrystalReportDeploymentDownloadFailure
{
    None = 0,
    SourceChanged = 1,
    Unavailable = 2
}

public sealed record CrystalReportDeploymentDownloadResult(
    FileUpload? File,
    CrystalReportDeploymentDownloadFailure Failure)
{
    public bool IsSuccess => File is not null && Failure == CrystalReportDeploymentDownloadFailure.None;
}

public sealed record DiscoveredCrystalReportResponse(
    string SourceId,
    string EntityKey,
    string ReportKey,
    string FileName,
    string DisplayName,
    string? Subject,
    long Size,
    string Sha256,
    DateTime LastModifiedUtc,
    bool IsImportable,
    string? ValidationReason,
    bool IsImported);

public sealed record GlobalCrystalReportCandidatePage(
    IReadOnlyList<DiscoveredCrystalReportResponse> Items,
    int TotalCount);

public sealed record ImportDiscoveredCrystalReportRequest(
    string SourceId,
    string ExpectedSha256,
    string? Description);
