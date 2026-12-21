using ErpSystem.Modules.Reporting.Application.Abstractions.Persistence;
using ErpSystem.BuildingBlocks.Application.Abstractions.Messaging;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Abstractions;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Coordination;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Contracts;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Errors;
using ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Validation;
using ErpSystem.Modules.Reporting.Domain.Analytics.CrystalReports.Entities;
using MediatR;

namespace ErpSystem.Modules.Reporting.Application.Features.Analytics.CrystalReports.Commands;

public interface IReportColorThemeCommand : ICommand<Result<CrystalReportDetailResponse>>
{
    Guid ReportId { get; }
    string RowVersion { get; }
    string ColorTheme { get; }
}

public sealed record SetReportColorThemeCommand(Guid ReportId, string RowVersion, string ColorTheme)
    : IReportColorThemeCommand;

public sealed record SetGlobalReportColorThemeCommand(Guid ReportId, string RowVersion, string ColorTheme)
    : IReportColorThemeCommand;

public abstract class ReportColorThemeValidator<T> : AbstractValidator<T> where T : IReportColorThemeCommand
{
    protected ReportColorThemeValidator()
    {
        RuleFor(x => x.ReportId).NotEmpty();
        RuleFor(x => x.RowVersion).NotEmpty().Must(PublishCrystalReportVersionCommandValidator.IsSqlServerRowVersion);
        RuleFor(x => x.ColorTheme).Must(ReportColorTheme.IsValid);
    }
}

public sealed class SetReportColorThemeValidator : ReportColorThemeValidator<SetReportColorThemeCommand>;
public sealed class SetGlobalReportColorThemeValidator : ReportColorThemeValidator<SetGlobalReportColorThemeCommand>;

public sealed class SetReportColorThemeHandler(
    ICrystalReportStore store,
    ICurrentPermissionChecker permissions,
    IReportingUnitOfWork unitOfWork,
    CrystalReportErrors errors)
    : ICommandHandler<SetReportColorThemeCommand, Result<CrystalReportDetailResponse>>
{
    public async Task<Result<CrystalReportDetailResponse>> Handle(
        SetReportColorThemeCommand request, CancellationToken cancellationToken)
    {
        if (!PublishCrystalReportVersionCommandHandler.TryDecodeRowVersion(request.RowVersion, out var rowVersion))
            return Result.Failure<CrystalReportDetailResponse>(errors.CrystalReportInvalidRowVersion);

        var result = await unitOfWork.ExecuteAtomicallyAsync([CrystalReportLocks.Report(request.ReportId)], async token =>
        {
            var report = await store.GetForUpdateAsync(request.ReportId, token);
            if (report is null || report.IsDeleted ||
                !permissions.HasPermission(ReportingPermissions.EditCrystalReportAccess) &&
                !await store.HasRightAsync(report.Id, CrystalReportRight.Publish, token))
                return Result.Failure(errors.CrystalReportNotFound);
            if (!report.RowVersion.SequenceEqual(rowVersion))
                return Result.Failure(errors.CrystalReportConcurrencyConflict);
            store.ApplyOriginalRowVersion(report, rowVersion);
            report.SetColorTheme(request.ColorTheme);
            await unitOfWork.SaveChangesAsync(token);
            return Result.Success();
        }, cancellationToken);
        if (!result.IsSuccess) return Result.Failure<CrystalReportDetailResponse>(result.Error);
        var detail = await store.GetDetailAsync(request.ReportId, false, null, true, cancellationToken);
        return detail is null ? Result.Failure<CrystalReportDetailResponse>(errors.CrystalReportNotFound) : Result.Success(detail);
    }
}

public sealed class SetGlobalReportColorThemeHandler(
    IGlobalCrystalReportStore store,
    GlobalCrystalReportPolicy policy,
    IGlobalCrystalReportAccessStore access,
    IReportingUnitOfWork unitOfWork,
    CrystalReportErrors errors)
    : ICommandHandler<SetGlobalReportColorThemeCommand, Result<CrystalReportDetailResponse>>
{
    public async Task<Result<CrystalReportDetailResponse>> Handle(
        SetGlobalReportColorThemeCommand request, CancellationToken cancellationToken)
    {
        if (!policy.EditableEntities().Any(key => policy.Allows(key, ReportingPermissions.PublishGlobalCrystalReports)))
            return Result.Failure<CrystalReportDetailResponse>(errors.GlobalCrystalReportForbidden);
        if (!PublishCrystalReportVersionCommandHandler.TryDecodeRowVersion(request.RowVersion, out var rowVersion))
            return Result.Failure<CrystalReportDetailResponse>(errors.CrystalReportInvalidRowVersion);

        var result = await unitOfWork.ExecuteAtomicallyAsync([$"global-crystal:report:{request.ReportId:N}"], async token =>
        {
            var report = await store.FindAsync(request.ReportId, token);
            if (report is null || report.IsDeleted ||
                !policy.Allows(report.EntityKey, ReportingPermissions.PublishGlobalCrystalReports) ||
                !policy.BypassesRoleGrants(report.EntityKey) &&
                !await access.HasRightAsync(report.Id, CrystalReportRight.Publish, token))
                return Result.Failure(errors.CrystalReportNotFound);
            if (!report.RowVersion.SequenceEqual(rowVersion))
                return Result.Failure(errors.CrystalReportConcurrencyConflict);
            store.ApplyRowVersion(report, rowVersion);
            report.SetColorTheme(request.ColorTheme);
            await unitOfWork.SaveChangesAsync(token);
            return Result.Success();
        }, cancellationToken);
        if (!result.IsSuccess) return Result.Failure<CrystalReportDetailResponse>(result.Error);
        var detail = await store.DetailAsync(request.ReportId, cancellationToken);
        return detail is null ? Result.Failure<CrystalReportDetailResponse>(errors.CrystalReportNotFound) : Result.Success(detail);
    }
}
